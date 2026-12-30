// The website's "Review extracted medicines" section (PrescriptionFlow.tsx):
// per-medicine panel with the ten fields and the website's labels, preserved
// OCR text, read-only confidence and review flag, confirmation panel, and the
// dosage instructions as written. Mobile difference: saving the review and
// confirming happen in one step (the same two server calls, in order).
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';

import { ApiError, userMessage } from '@/api/errors';
import type { InstructionSnapshot, MedicineForm, MedicineRecord, MedicineSnapshot } from '@/api/prescriptions';
import { WorkflowSteps } from '@/components/analysis';
import { Checkbox, ChipGroup, TextField } from '@/components/form';
import { Icon } from '@/components/Icon';
import { PrescriptionExplanation } from '@/components/PrescriptionExplanation';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Badge, Button, EmptyState, Notice, Panel, ReadOnlyValue, Screen, TextLink } from '@/components/ui';
import { translate, translateError, translateReason, useLanguage } from '@/i18n';
import { usePrescription } from '@/state/prescription';
import { radius, useTheme } from '@/theme';

/** The website's field labels (PrescriptionFlow.tsx `labels`). */
const LABELS: Record<keyof MedicineRecord, string> = {
  raw_text: 'Original medicine text',
  name: 'Medicine name',
  salt: 'Printed ingredient',
  strength: 'Written strength',
  form: 'Form',
  frequency_pattern: 'Written frequency',
  duration_days: 'Duration in days',
  timing: 'Written timing',
  confidence: 'Extraction confidence (uncalibrated)',
  needs_review: 'Extraction review flag',
};
/** SectionReview.tsx labels for dosage instructions. */
const INSTRUCTION_LABELS: [keyof InstructionSnapshotRecord, string][] = [
  ['medicine_name_raw', 'Medicine name as written'],
  ['raw_text', 'Original instruction / test text'],
  ['dose_quantity_raw', 'Dose quantity as written'],
  ['dose_unit_raw', 'Dose unit as written'],
  ['frequency_raw', 'Frequency as written'],
  ['route_raw', 'Route as written'],
  ['timing_raw', 'Timing as written'],
  ['duration_raw', 'Duration as written'],
];
type InstructionSnapshotRecord = NonNullable<InstructionSnapshot['payload']>['instructions'][number];

type FormChoice = MedicineForm | '';
const FORM_OPTIONS: { value: FormChoice; label: string }[] = [
  { value: '', label: 'Unknown / not recorded' },
  { value: 'tablet', label: 'tablet' },
  { value: 'capsule', label: 'capsule' },
  { value: 'syrup', label: 'syrup' },
  { value: 'drops', label: 'drops' },
];
type TextKey = 'raw_text' | 'name' | 'salt' | 'strength' | 'frequency_pattern' | 'timing';

function SectionHead({ eyebrow, title, badge }: { eyebrow: string; title: string; badge?: React.ReactNode }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={{ gap: 8 }}>
      <AppText variant="eyebrow" color={colors.primary}>
        {t(eyebrow)}
      </AppText>
      <AppText variant="title" style={{ fontSize: 22, lineHeight: 30 }}>
        {t(title)}
      </AppText>
      {badge}
    </View>
  );
}

function ReviewContent() {
  const { medicines, instructions, active, expired, retryReading, clear } = usePrescription();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (expired || !medicines) {
    return (
      <Screen>
        <EmptyState
          icon="time"
          title="Please upload your prescription again"
          message="The server keeps an uploaded prescription for at most 30 minutes, and loses it if it restarts. Your previous one is no longer there.">
          <Button
            title="Upload prescription"
            icon="upload"
            onPress={() => {
              clear();
              router.back();
            }}
          />
        </EmptyState>
      </Screen>
    );
  }

  if (medicines.status === 'failed' || medicines.status === 'not_requested') {
    const failed = medicines.status === 'failed';
    return (
      <Screen>
        <SectionHead eyebrow="MEDICINES · INDEPENDENT CONFIRMATION SCOPE" title="Review extracted medicines" badge={<Badge tone="muted">Awaiting extraction</Badge>} />
        {failed ? (
          <Notice tone="danger" title="Extraction failed — no successful result.">
            <View style={{ gap: 6 }}>
              <AppText variant="caption" color={colors.errorText}>
                {medicines.error ? translateError(medicines.error.category, medicines.error.message) : ''}
              </AppText>
              <AppText variant="caption" color={colors.errorText}>
                {t('No automatic API or network retry was made. A retry is a new explicit request; do not retry a consumed guarded diagnostic attempt.')}
              </AppText>
            </View>
          </Notice>
        ) : (
          <Panel>
            <AppText variant="caption" muted>
              {t('No completed extraction yet. Upload an image, then choose Analyze with AI.')}
            </AppText>
          </Panel>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        <Button
          title={failed ? 'Retry AI analysis' : 'Analyze Prescription with AI'}
          icon="sparkles"
          loading={busy}
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await retryReading();
            } catch (e) {
              setError(translate(userMessage(e)));
            } finally {
              setBusy(false);
            }
          }}
        />
        <Button
          title="Scan a different prescription"
          variant="secondary"
          onPress={() => {
            clear();
            router.back();
          }}
        />
      </Screen>
    );
  }

  // Keyed by revision: a new server revision resets the editable draft.
  return <ReviewForm key={medicines.revision} medicines={medicines} instructions={instructions} imageUri={active?.imageUri ?? null} />;
}

function ReviewForm({ medicines, instructions, imageUri }: { medicines: MedicineSnapshot; instructions: InstructionSnapshot | null; imageUri: string | null }) {
  const { saveAndConfirm, clear, prefill } = usePrescription();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [records, setRecords] = useState<MedicineRecord[]>(() => medicines.records ?? []);
  // Which written direction belongs to each medicine: only ever the user's choice.
  const [links, setLinks] = useState<(string | null)[]>(() =>
    (medicines.records ?? []).map((_, i) => {
      const p = prefill?.medicines[i];
      return p?.relationship === 'confirmed_link' ? p.instruction_id : null;
    }),
  );
  const [linkWarning, setLinkWarning] = useState(false);
  const [durations, setDurations] = useState<string[]>(() => (medicines.records ?? []).map((r) => (r.duration_days ? String(r.duration_days) : '')));
  const [dirty, setDirty] = useState(false);
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; gone: boolean } | null>(null);

  const confirmed = medicines.confirmed && !dirty;
  const durationErrors = durations.map((d) => (d.trim() === '' || /^[1-9]\d{0,2}$/.test(d.trim()) ? null : t('Enter whole days, e.g. 5')));

  function edit(index: number, patch: Partial<MedicineRecord>) {
    // As on the website: any edit flags the record for review and removes confirmation.
    setRecords((list) => list.map((r, i) => (i === index ? { ...r, ...patch, needs_review: true } : r)));
    setDirty(true);
    setAck(false);
  }
  function pickDirection(index: number, id: string) {
    const chosen = id || null;
    // A direction belongs to one medicine: choosing it here unlinks it elsewhere.
    setLinks((list) => list.map((x, i) => (i === index ? chosen : chosen && x === chosen ? null : x)));
    setDirty(true);
    setAck(false);
  }
  const editText = (index: number, key: TextKey, value: string) => edit(index, { [key]: value.trim() === '' ? null : value });
  function editDuration(index: number, value: string) {
    setDurations((list) => list.map((d, i) => (i === index ? value : d)));
    const trimmed = value.trim();
    edit(index, { duration_days: /^[1-9]\d{0,2}$/.test(trimmed) ? Number(trimmed) : null });
  }

  async function confirm() {
    setError(null);
    setBusy(true);
    try {
      const clean = records.map((r) => ({
        ...r,
        raw_text: r.raw_text?.trim() || null,
        name: r.name?.trim() || null,
        salt: r.salt?.trim() || null,
        strength: r.strength?.trim() || null,
        frequency_pattern: r.frequency_pattern?.trim() || null,
        timing: r.timing?.trim() || null,
      }));
      const failed = await saveAndConfirm(clean, links);
      setLinkWarning(failed > 0);
      setDirty(false);
    } catch (e) {
      setError({ message: translate(userMessage(e)), gone: e instanceof ApiError && e.category === 'workspace_expired' });
    } finally {
      setBusy(false);
    }
  }

  const original = medicines.original_records ?? [];
  const directions = instructions?.payload?.instructions ?? [];
  const startOver = () => {
    clear();
    router.back();
  };

  return (
    <Screen>
      <WorkflowSteps current={confirmed ? 3 : 2} />
      {imageUri && (
        <Image
          source={{ uri: imageUri }}
          style={{ width: '100%', height: 220, borderRadius: radius.input, backgroundColor: colors.surfaceMuted }}
          resizeMode="contain"
          accessibilityLabel={translate('{0} selected for your review', [translate('Prescription image')])}
        />
      )}

      <SectionHead
        eyebrow="MEDICINES · INDEPENDENT CONFIRMATION SCOPE"
        title="Review extracted medicines"
        badge={<Badge tone={confirmed ? 'green' : 'muted'}>{confirmed ? 'Confirmed by server' : 'Review required'}</Badge>}
      />
      <AppText variant="caption" muted>
        {t(
          'Check every field, including unknown values, against the image. Confidence and the extraction review flag describe the original OCR result and are read-only. They are not measured accuracy or proof of clinical correctness.',
        )}
      </AppText>

      {confirmed && linkWarning && (
        <Notice tone="warning" title="Some directions could not be linked">
          Your medicines are confirmed. For the unlinked ones, enter the dose and duration yourself in the planner.
        </Notice>
      )}
      {confirmed && (
        <>
          <Notice tone="success" title="Medicines confirmed">
            Add them to your planner to get reminders. You will choose the dose and times for each one.
          </Notice>
          <Button title="Add medicines to planner" icon="calendar-days" onPress={() => router.navigate('/planner')} />
        </>
      )}
      {records.length === 0 && (
        <Notice>Extraction succeeded with zero medicines. No records were invented. You may explicitly review and confirm this empty result.</Notice>
      )}

      {records.map((record, index) => (
        <Panel key={index}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <AppText variant="heading">
              {t('Medicine ')}
              {index + 1}
            </AppText>
            <Badge tone={record.needs_review ? 'coral' : 'muted'}>{record.needs_review ? 'OCR flagged for review' : 'Still requires your review'}</Badge>
          </View>
          <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border, gap: 4 }}>
            <AppText variant="micro" muted>
              {t('ORIGINAL OCR TEXT · PRESERVED')}
            </AppText>
            <AppText>{original[index]?.raw_text ?? t('Unknown / not recorded')}</AppText>
          </View>

          <TextField label={LABELS.raw_text} value={record.raw_text ?? ''} onChangeText={(v) => editText(index, 'raw_text', v)} placeholder={t('Unknown / not recorded')} multiline editable={!busy} />
          <TextField label={LABELS.name} value={record.name ?? ''} onChangeText={(v) => editText(index, 'name', v)} placeholder={t('Unknown / not recorded')} editable={!busy} />
          <TextField label={LABELS.salt} value={record.salt ?? ''} onChangeText={(v) => editText(index, 'salt', v)} placeholder={t('Unknown / not recorded')} editable={!busy} />
          <TextField label={LABELS.strength} value={record.strength ?? ''} onChangeText={(v) => editText(index, 'strength', v)} placeholder={t('Unknown / not recorded')} editable={!busy} />
          <ChipGroup<FormChoice> label={LABELS.form} options={FORM_OPTIONS} value={record.form ?? ''} onChange={(v) => edit(index, { form: v === '' ? null : v })} />
          <TextField
            label={LABELS.frequency_pattern}
            value={record.frequency_pattern ?? ''}
            onChangeText={(v) => editText(index, 'frequency_pattern', v)}
            placeholder={t('Unknown / not recorded')}
            editable={!busy}
          />
          <TextField
            label={LABELS.duration_days}
            value={durations[index]}
            onChangeText={(v) => editDuration(index, v)}
            keyboardType="number-pad"
            placeholder={t('Unknown / not recorded')}
            error={durationErrors[index]}
            editable={!busy}
          />
          <TextField label={LABELS.timing} value={record.timing ?? ''} onChangeText={(v) => editText(index, 'timing', v)} placeholder={t('Unknown / not recorded')} editable={!busy} />
          {instructions?.status === 'succeeded' && directions.length > 0 && (
            <View style={{ gap: 6 }}>
              <ChipGroup<string>
                label="Direction for this medicine"
                groupLabel={t('Direction for medicine {0}', [index + 1])}
                translateOptions={false}
                options={[
                  { value: '', label: t('Not linked') },
                  ...directions.map((d, i) => ({ value: d.instruction_id, label: `${i + 1}. ${d.raw_text ?? t('Unknown / not recorded')}` })),
                ]}
                value={links[index] ?? ''}
                onChange={(v) => !busy && pickDirection(index, v)}
              />
              <AppText variant="caption" muted>
                {t('Pick the line written for this medicine. MediSaathi does not guess this link. A dose, unit and duration written in that line can then fill in your planner for you to check.')}
              </AppText>
            </View>
          )}
          {(['confidence', 'needs_review'] as const).map((field) => {
            const value = original[index]?.[field] ?? record[field];
            return (
              <View key={field} style={{ gap: 9 }}>
                <AppText variant="label" color={colors.label}>
                  {t(LABELS[field])}
                </AppText>
                <ReadOnlyValue>{value === null ? t('Unknown / not recorded') : t(String(value))}</ReadOnlyValue>
              </View>
            );
          })}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <Icon name="alert-triangle" size={15} color={colors.warning} />
            <AppText variant="caption" color={colors.warning} style={{ flex: 1 }}>
              {t('Unknown values remain null. Do not guess doses, ingredients or dates.')}
            </AppText>
          </View>
          {/* PatientMedicineExplanation: only for confirmed medicines. */}
          {confirmed && record.name && (
            <TextLink title="Medicine information" onPress={() => router.push({ pathname: '/medicine-info', params: { index: String(index) } })} />
          )}
        </Panel>
      ))}

      {/* confirmation-panel */}
      {!confirmed && (
        <Panel>
          <AppText variant="caption" muted>
            {t(dirty ? 'Unsaved edits. Confirmation and explanation are unavailable.' : 'Save the current records, including any unknown values, before confirming.')}
          </AppText>
          <Checkbox
            checked={ack}
            onChange={setAck}
            disabled={busy}
            label=" I have reviewed every field against the image, including unknown values and warnings. Confirmation does not authorize treatment or scheduling."
          />
          <Button title="Confirm medicines" icon="shield-checkmark" loading={busy} disabled={!ack || durationErrors.some(Boolean)} onPress={() => void confirm()} />
        </Panel>
      )}
      {error && (
        <Notice tone="danger">
          <View style={{ gap: 6 }}>
            <AppText variant="caption" color={colors.errorText}>
              {error.message}
            </AppText>
            {error.gone && <TextLink title="Upload prescription" onPress={startOver} />}
          </View>
        </Notice>
      )}

      {/* Dosage instructions (SectionReview), shown as written. */}
      {instructions && (
        <View style={{ gap: 14 }}>
          <SectionHead
            eyebrow="DOSAGE INSTRUCTIONS · INDEPENDENT CONFIRMATION SCOPE"
            title="Dosage instructions"
            badge={<Badge tone={instructions.confirmed ? 'green' : 'muted'}>{instructions.confirmed ? 'Confirmed by server' : 'Review required'}</Badge>}
          />
          {instructions.status === 'failed' && (
            <Notice tone="danger">{instructions.error ? translateError(instructions.error.category, instructions.error.message) : 'Extraction failed — no successful result.'}</Notice>
          )}
          {instructions.status === 'succeeded' && directions.length === 0 && <Notice>Extraction succeeded with zero records. No records were invented.</Notice>}
          {directions.map((d, i) => (
            <Panel key={d.instruction_id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <AppText variant="subheading">{`${t('Dosage instructions')} ${i + 1}`}</AppText>
                <Badge tone={d.needs_review ? 'coral' : 'muted'}>{d.needs_review ? 'OCR flagged for review' : 'Still requires your review'}</Badge>
              </View>
              {INSTRUCTION_LABELS.map(([field, label]) => (
                <View key={field} style={{ gap: 6 }}>
                  <AppText variant="caption" color={colors.label}>
                    {t(label)}
                  </AppText>
                  <ReadOnlyValue>{(d[field] as string | null) ?? t('Unknown / not recorded')}</ReadOnlyValue>
                </View>
              ))}
              <AppText variant="caption" muted>
                {t('Uncertainties: ')}
                {d.uncertainty_reasons.map(translateReason).join(', ') || t('None reported')}
              </AppText>
            </Panel>
          ))}
          <Notice>Instructions are shown exactly as read. The app never turns written patterns into times or doses.</Notice>
        </View>
      )}

      {confirmed && <PrescriptionExplanation source={medicines} records={records} />}

      {confirmed && <Button title="Scan a different prescription" variant="secondary" icon="scan" onPress={startOver} />}
    </Screen>
  );
}

export default function Review() {
  return (
    <NeedsServer title="Review extracted medicines">
      <ReviewContent />
    </NeedsServer>
  );
}
