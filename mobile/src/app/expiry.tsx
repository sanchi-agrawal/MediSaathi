// Strip photo → upload → the server reads it → review → confirm → the server's
// expiry status. The app shows dates only as printed or as the server read
// them, and never works out an expiry itself.
import { useState } from 'react';
import { Image, Linking } from 'react-native';

import { ApiError, userMessage } from '@/api/errors';
import {
  analyzeStrip,
  confirmStrip,
  reviewStrip,
  uploadStrip,
  type Association,
  type ExpiryState,
  type LabelKind,
  type ProductAssociation,
  type StripEdits,
  type StripSnapshot,
} from '@/api/strips';
import { Checkbox, ChipGroup, TextField } from '@/components/form';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Badge, Button, Card, LoadingRow, Notice, PageHeading, Panel, PanelHeading, Screen, TextLink } from '@/components/ui';
import { translate, translateError, useLanguage } from '@/i18n';
import { useElapsedSeconds } from '@/hooks/useElapsedSeconds';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { PhotoQualityNotice } from '@/components/PhotoQualityNotice';
import { prepareImage } from '@/lib/image';
import { formatDate } from '@/lib/format';
import { radius, useTheme } from '@/theme';

const KIND_LABEL: Record<LabelKind, string> = {
  expiry: 'Expiry date',
  manufacturing: 'Manufacturing date',
  batch: 'Batch',
  use_before: 'Use before',
  unknown: 'Other date',
};

const PRODUCT_OPTIONS: { value: ProductAssociation; label: string }[] = [
  { value: 'single_product', label: 'One medicine' },
  { value: 'multiple_products', label: 'Several medicines' },
  { value: 'unclear', label: 'Not sure' },
];

const ASSOCIATION_OPTIONS: { value: Association; label: string }[] = [
  { value: 'same_product', label: 'This medicine' },
  { value: 'unclear', label: 'Not sure' },
];

const STATUS: Record<ExpiryState, { tone: 'danger' | 'success' | 'warning'; title: string; text: string }> = {
  expired: {
    tone: 'danger',
    title: 'Expired',
    text: 'By the date you confirmed, this medicine is past its expiry. Do not use it; ask a pharmacist how to dispose of it.',
  },
  not_expired_by_date: {
    tone: 'success',
    title: 'Not expired by date',
    text: 'By the date you confirmed, the expiry has not passed. This only compares dates: it does not show whether the medicine was stored properly.',
  },
  unclear: {
    tone: 'warning',
    title: 'Unclear',
    text: 'The server could not decide from the confirmed details (for example, the expiry is this month, or a date was marked "Not sure"). Check the pack or ask a pharmacist.',
  },
};

function editsFrom(s: StripSnapshot): StripEdits {
  const p = s.payload!;
  return {
    medicine_name: p.medicine_name,
    batch_number: p.batch_number,
    product_association: p.product_association,
    date_observations: p.date_observations.map((o) => ({
      raw_label: o.raw_label,
      raw_date_text: o.raw_date_text,
      raw_text: o.raw_text,
      association: o.association,
    })),
  };
}

const orNull = (text: string) => (text.trim() ? text : null);

function ReviewForm({ snapshot, onConfirmed, onError }: { snapshot: StripSnapshot; onConfirmed: (s: StripSnapshot) => void; onError: (e: unknown) => void }) {
  const [edits, setEdits] = useState<StripEdits>(() => editsFrom(snapshot));
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const p = snapshot.payload!;

  const setObservation = (i: number, change: Partial<StripEdits['date_observations'][number]>) =>
    setEdits((prev) => ({ ...prev, date_observations: prev.date_observations.map((o, j) => (j === i ? { ...o, ...change } : o)) }));

  async function confirm() {
    setBusy(true);
    try {
      const reviewed = await reviewStrip(snapshot, edits);
      onConfirmed(await confirmStrip(reviewed));
    } catch (error) {
      onError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card>
        <AppText variant="subheading" t>Expiry as read from the photo</AppText>
        <AppText>{p.raw_expiry_text ?? 'No expiry text found'}</AppText>
        {p.expiry && <AppText variant="caption" muted>{translate('Read by the server as {0}', [p.expiry.iso])}</AppText>}
        {p.issues.length > 0 && <AppText variant="caption" muted>{translate('Notes from the reader: {0}', [p.issues.join(', ').replace(/_/g, ' ')])}</AppText>}
      </Card>

      <Notice tone="info">Check each detail against the strip and correct anything that is wrong. Type dates exactly as printed.</Notice>

      <TextField label="Medicine name (as printed)" value={edits.medicine_name ?? ''} onChangeText={(t) => setEdits({ ...edits, medicine_name: orNull(t) })} />
      <TextField label="Batch number" value={edits.batch_number ?? ''} onChangeText={(t) => setEdits({ ...edits, batch_number: orNull(t) })} autoCapitalize="characters" />
      <ChipGroup label="This strip shows" options={PRODUCT_OPTIONS} value={edits.product_association} onChange={(v) => setEdits({ ...edits, product_association: v })} />

      {p.date_observations.map((o, i) => (
        <Card key={i}>
          <AppText variant="subheading">{translate(KIND_LABEL[o.label_kind])}</AppText>
          {o.uncertain && <Notice tone="warning">The reader was not sure about this date. Check it carefully.</Notice>}
          <TextField label="Label as printed (e.g. EXP.)" value={edits.date_observations[i].raw_label ?? ''} onChangeText={(t) => setObservation(i, { raw_label: orNull(t) })} />
          <TextField label="Date as printed (e.g. 12/2027)" value={edits.date_observations[i].raw_date_text ?? ''} onChangeText={(t) => setObservation(i, { raw_date_text: orNull(t) })} />
          <ChipGroup label="Belongs to" options={ASSOCIATION_OPTIONS} value={edits.date_observations[i].association} onChange={(v) => setObservation(i, { association: v })} />
        </Card>
      ))}

      <Checkbox checked={checked} onChange={setChecked} label="I checked these details against the strip." />
      <Button title="Confirm and check expiry" icon="checkmark-circle" disabled={!checked} loading={busy} onPress={() => void confirm()} />
    </>
  );
}

function Result({ snapshot, onEdit, onNew }: { snapshot: StripSnapshot; onEdit: () => void; onNew: () => void }) {
  const p = snapshot.payload;
  const status = snapshot.expiry_status;
  const view = status ? STATUS[status.state] : STATUS.unclear;
  return (
    <>
      <ExpiryStatus snapshot={snapshot} />
      <Notice tone={view.tone} title={view.title}>
        {view.text}
      </Notice>
      <Card>
        {p?.medicine_name && <AppText variant="subheading">{p.medicine_name}</AppText>}
        <AppText>{translate('Expiry you confirmed: {0}', [p?.raw_expiry_text ?? translate('none found')])}</AppText>
        {p?.batch_number && <AppText variant="caption" muted>{translate('Batch {0}', [p.batch_number])}</AppText>}
        {status && <AppText variant="caption" muted>{translate('Checked by the server against {0}.', [formatDate(status.as_of)])}</AppText>}
      </Card>
      <Button title="Correct the details" icon="create" variant="secondary" onPress={onEdit} />
      <Button title="Check another strip" icon="camera" variant="ghost" onPress={onNew} />
    </>
  );
}

function ExpiryContent() {
  const { colors } = useTheme();
  const { picked, setPicked, cameraDenied, takePhoto, chooseFromGallery, quality, dismissQuality } = usePhotoPicker();
  const [snapshot, setSnapshot] = useState<StripSnapshot | null>(null);
  const [step, setStep] = useState<'preparing' | 'uploading' | 'reading' | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const elapsed = useElapsedSeconds(step !== null);

  function reset() {
    setSnapshot(null);
    setPicked(null);
    setEditing(false);
    setError(null);
  }

  function fail(e: unknown) {
    if (e instanceof ApiError && e.category === 'stale_result') {
      reset();
      setError('This strip photo is no longer on the server (it keeps it for at most 30 minutes). Please take the photo again.');
      return;
    }
    setError(translate(userMessage(e)));
  }

  async function read(existing?: StripSnapshot) {
    setError(null);
    try {
      let s = existing;
      if (!s) {
        if (!picked) return;
        setStep('preparing');
        const prepared = await prepareImage(picked);
        setStep('uploading');
        s = await uploadStrip(prepared.bytes, prepared.mime, prepared.filename);
        setSnapshot(s);
      }
      setStep('reading');
      s = await analyzeStrip(s);
      setSnapshot(s);
      setEditing(true);
    } catch (e) {
      fail(e);
    } finally {
      setStep(null);
    }
  }

  if (step) {
    const text = step === 'preparing' ? 'Preparing your photo…' : step === 'uploading' ? 'Uploading and validating your image…' : 'Analyzing strip…';
    return (
      <Card>
        <LoadingRow text={text} detail={translate('{0} s elapsed', [elapsed])} />
      </Card>
    );
  }

  return (
    <>
      {error && <Notice tone="danger">{error}</Notice>}

      {snapshot && snapshot.status !== 'succeeded' && (
        <>
          <Notice tone="danger" title="The strip could not be read">
            {snapshot.error ? translateError(snapshot.error.category, snapshot.error.message) : translate('Reading did not finish.')}
          </Notice>
          <Button title="Try reading again" icon="refresh" onPress={() => void read(snapshot)} />
          <Button title="Take a new photo" variant="ghost" onPress={reset} />
        </>
      )}

      {snapshot?.status === 'succeeded' && snapshot.payload && (
        snapshot.confirmed && !editing ? (
          <Result snapshot={snapshot} onEdit={() => setEditing(true)} onNew={reset} />
        ) : (
          <ReviewForm
            key={snapshot.revision}
            snapshot={snapshot}
            onConfirmed={(s) => {
              setSnapshot(s);
              setEditing(false);
            }}
            onError={fail}
          />
        )
      )}

      {!snapshot && (
        <Panel>
          <PanelHeading icon="scan" title="Your medicine-strip image" description="Separate from every prescription image and confirmation." />
          {picked ? (
            <Image
              source={{ uri: picked.uri }}
              style={{ width: '100%', aspectRatio: picked.width && picked.height ? picked.width / picked.height : 4 / 3, maxHeight: 360, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }}
              resizeMode="contain"
              accessibilityLabel="Selected strip photo"
            />
          ) : (
            <AppText variant="caption" muted>
              {translate('Photograph the side with the printed dates. Hold the strip flat and avoid glare on the foil.')}
            </AppText>
          )}
          {picked && <PhotoQualityNotice quality={quality} onRetake={() => void takePhoto()} onDismiss={dismissQuality} />}
          <Button title={picked ? 'Retake photo' : ' Take photo'} icon="camera" variant={picked ? 'secondary' : 'primary'} onPress={() => void takePhoto()} />
          <Button title="Choose from gallery" icon="images" variant="secondary" onPress={() => void chooseFromGallery()} />
          {cameraDenied && (
            <Notice tone="warning" title="Camera permission needed">
              <AppText variant="caption">Allow camera access in Settings, or choose a photo from your gallery instead.</AppText>
              <TextLink title="Open settings" onPress={() => void Linking.openSettings()} />
            </Notice>
          )}
          <Button title="Analyze strip with AI" icon="scan" disabled={!picked} onPress={() => void read()} />
          <AppText variant="caption" muted>
            {translate('Only an explicit action submits the image. Gemini mode performs real OCR; offline fixture mode returns static simulated data.')}
          </AppText>
        </Panel>
      )}
      {!snapshot?.confirmed && <ExpiryStatus snapshot={null} />}
    </>
  );
}

/** The website's "Expiry status" panel: the server's state, shown exactly. */
function ExpiryStatus({ snapshot }: { snapshot: StripSnapshot | null }) {
  const { t } = useLanguage();
  const status = snapshot?.confirmed ? snapshot.expiry_status : null;
  const state = status?.state ?? 'unclear';
  return (
    <Panel accessibilityLabel={t('Expiry status')}>
      {status && <AppText variant="caption" muted>{`${t('Compared on')}: ${formatDate(status.as_of)}`}</AppText>}
      <AppText variant="heading">
        {t(state === 'expired' ? 'Expired' : state === 'not_expired_by_date' ? 'Not expired according to the confirmed date' : 'Expiry date unclear / not confirmed')}
      </AppText>
      <AppText variant="caption" muted>
        {t('Month-only dates are compared by calendar month: a past month is expired, a future month is not expired by date, and the current month remains unclear. No expiry day is invented.')}
      </AppText>
      <AppText variant="caption" muted>
        {t('A printed expiry date does not establish medicine safety or storage quality.')}
      </AppText>
    </Panel>
  );
}

export default function Expiry() {
  return (
    <NeedsServer title="Medicine Strip Expiry Scanner">
      <Screen>
        <PageHeading
          eyebrow="CHECK THE SMALL PRINT"
          title="Medicine Strip Expiry Scanner"
          description="Transcribe printed strip labels. Keep unclear dates unknown."
          action={<Badge tone="coral">Temporary workspace · prescriptions are not saved to your account</Badge>}
        />
        <ExpiryContent />
        <Notice>Never infer expiry from manufacturing/batch dates, an unclear label or shelf life. USE BEFORE is preserved separately. Verify all details with a pharmacist.</Notice>
        <Notice>A product link inside this photo is not an association with a prescription medicine. This workflow creates no medicine inventory, schedule or reminders.</Notice>
      </Screen>
    </NeedsServer>
  );
}
