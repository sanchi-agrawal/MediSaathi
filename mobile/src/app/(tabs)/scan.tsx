// The website's Prescription analysis page, upload half (PrescriptionFlow.tsx):
// heading, workflow steps, "Your prescription" upload panel with section
// choice, care panel, progress and error states. Review continues on the
// Review screen. Mobile differences: camera capture and JPEG/PNG photos only
// (the photo is resized before upload), no PDF/DOCX/TXT.
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, View } from 'react-native';

import { userMessage } from '@/api/errors';
import { CarePanel, SectionOption, WorkflowSteps } from '@/components/analysis';
import { Icon } from '@/components/Icon';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Badge, Button, LoadingRow, Notice, PageHeading, Panel, PanelHeading, Screen, TextLink } from '@/components/ui';
import { useElapsedSeconds } from '@/hooks/useElapsedSeconds';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { PhotoQualityNotice } from '@/components/PhotoQualityNotice';
import { translate, useLanguage } from '@/i18n';
import { usePrescription, WORKSPACE_TTL_MS, type ScanStep, type Scopes } from '@/state/prescription';
import { radius, useTheme } from '@/theme';

// Website wording where it exists ("Uploading and validating your image…",
// "Waiting for extraction service…"); the photo preparation step is mobile only.
const STEP_TEXT: Record<ScanStep, string> = {
  preparing: 'Preparing your photo…',
  uploading: 'Uploading and validating your image…',
  reading_medicines: 'Waiting for extraction service…',
  reading_directions: 'Waiting for extraction service…',
};
const STEP_SECTION: Record<ScanStep, string> = {
  preparing: 'Medicines',
  uploading: 'Medicines',
  reading_medicines: 'Medicines',
  reading_directions: 'Dosage instructions',
};

function minutesLeft(uploadedAt: number) {
  return Math.max(0, Math.floor((uploadedAt + WORKSPACE_TTL_MS - Date.now()) / 60_000));
}

function ScanContent() {
  const { active, medicines, expired, restoring, scan, clear, verify } = usePrescription();
  const { colors, tone } = useTheme();
  const { t } = useLanguage();
  const { picked, setPicked, cameraDenied, takePhoto, chooseFromGallery, quality, dismissQuality } = usePhotoPicker();
  const [scopes, setScopes] = useState<Scopes>({ medicines: true, instructions: true });
  const [step, setStep] = useState<ScanStep | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timing, setTiming] = useState<number | null>(null);
  const elapsed = useElapsedSeconds(step !== null);
  const busy = step !== null;
  const hasCurrent = !!(active && medicines);

  async function analyze() {
    if (!picked || (!scopes.medicines && !scopes.instructions)) return;
    setError(null);
    setTiming(null);
    const started = Date.now();
    try {
      await scan(picked, setStep, scopes);
      setPicked(null);
      setTiming((Date.now() - started) / 1000);
      router.push('/review');
    } catch (e) {
      setError(translate(userMessage(e)));
    } finally {
      setStep(null);
    }
  }

  return (
    <Screen>
      <PageHeading
        eyebrow="FROM IMAGE TO UNDERSTANDING"
        title="Prescription analysis"
        description="Upload, analyze, review and explicitly confirm. Your review always comes first."
        action={<Badge tone="coral">Temporary workspace · prescriptions are not saved to your account</Badge>}
      />
      <WorkflowSteps current={hasCurrent ? 2 : 1} />

      {expired && (
        <Notice tone="warning" title="Please upload your prescription again">
          The server keeps an uploaded prescription for at most 30 minutes, and loses it if it restarts. Your previous one is no longer there.
        </Notice>
      )}
      {restoring && <LoadingRow text="Restoring current server records…" />}

      {hasCurrent && !busy && (
        <Panel>
          <PanelHeading
            icon="file-scan"
            tone="blue"
            title={medicines!.confirmed ? 'Confirmed by server' : 'Review required'}
            description={translate('Kept on the server for up to {0} more minutes.', [minutesLeft(active!.uploadedAt)])}
          />
          <AppText variant="caption" muted>
            {translate('{0} medicine(s) found.', [medicines!.records?.length ?? 0])}
          </AppText>
          <Button title="Continue review" iconRight="arrow-forward" onPress={() => router.push('/review')} />
          <Button title="Scan a different prescription" variant="secondary" onPress={clear} />
        </Panel>
      )}

      {!hasCurrent && (
        <Panel>
          <PanelHeading icon="file-scan" tone="blue" title="Your prescription" description="PNG · JPG photo · Gemini extraction stays on Python." />
          {picked ? (
            <View style={{ gap: 10 }}>
              <Image
                source={{ uri: picked.uri }}
                style={{
                  width: '100%',
                  aspectRatio: picked.width && picked.height ? picked.width / picked.height : 3 / 4,
                  maxHeight: 420,
                  borderRadius: radius.input,
                  backgroundColor: colors.surfaceMuted,
                }}
                resizeMode="contain"
                accessibilityLabel={translate('{0} selected for your review', [translate('Prescription image')])}
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="checkmark-circle" size={14} color={colors.success} />
                <AppText variant="caption" color={colors.success} style={{ flex: 1 }}>
                  {t('Image selected. Server validation is still required.')}
                </AppText>
              </View>
              <AppText variant="caption" muted>
                {`${picked.width} × ${picked.height} px`}
              </AppText>
              {!busy && <PhotoQualityNotice quality={quality} onRetake={() => void takePhoto()} onDismiss={dismissQuality} />}
              <Button small variant="secondary" icon="close" title="Remove image" disabled={busy} onPress={() => setPicked(null)} />
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 12, paddingVertical: 20, paddingHorizontal: 12, borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, borderColor: tone('-5781a247') }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: tone('-278dda12') }}>
                <Icon name="upload" size={28} color={colors.blue} />
              </View>
              <AppText variant="subheading" style={{ textAlign: 'center' }}>
                {t('A clearer picture starts here.')}
              </AppText>
              <AppText variant="caption" muted style={{ textAlign: 'center' }}>
                {t('Take a photo or choose one from your gallery.')}
              </AppText>
              <View style={{ alignSelf: 'stretch', gap: 10 }}>
                <Button icon="camera" title=" Take photo" onPress={() => void takePhoto()} />
                <Button icon="images" variant="secondary" title="Choose from gallery" onPress={() => void chooseFromGallery()} />
              </View>
              <AppText variant="micro" muted>
                {t('PNG OR JPEG · RESIZED BEFORE UPLOAD')}
              </AppText>
            </View>
          )}
          {cameraDenied && (
            <Notice tone="warning" title="Camera permission needed">
              <View style={{ gap: 6 }}>
                <AppText variant="caption" color={colors.warning}>
                  {t('Allow camera access in Settings, or choose a photo from your gallery instead.')}
                </AppText>
                <TextLink title="Open settings" onPress={() => void Linking.openSettings()} />
              </View>
            </Notice>
          )}

          <View style={{ gap: 8 }}>
            <AppText variant="label">{t('Choose extraction sections')}</AppText>
            <SectionOption label="Medicines" checked={scopes.medicines} disabled={busy} onChange={(v) => setScopes((s) => ({ ...s, medicines: v }))} />
            <SectionOption label="Dosage instructions" checked={scopes.instructions} disabled={busy} onChange={(v) => setScopes((s) => ({ ...s, instructions: v }))} />
          </View>
          <Button
            icon="sparkles"
            title={busy ? 'Analyzing prescription…' : 'Analyze Prescription with AI'}
            loading={busy}
            disabled={!picked || busy || (!scopes.medicines && !scopes.instructions)}
            onPress={() => void analyze()}
          />
          <AppText variant="caption" muted>
            {t('Only this explicit action sends the file to the Python server. The verified extraction mode determines whether Gemini is called.')}
          </AppText>
        </Panel>
      )}

      {busy && step && (
        <Notice icon="loader">
          <View style={{ gap: 4 }}>
            <LoadingRow text={STEP_TEXT[step]} />
            <AppText variant="caption" color={colors.noticeText}>
              {`${t('Current section: ')}${t(STEP_SECTION[step])}. ${elapsed}${t(' s elapsed. ')}${
                elapsed >= 20
                  ? t('The request is still pending. You can keep this page open; no automatic retry will be sent.')
                  : t('Your original image and unknown values will be preserved for review.')
              }`}
            </AppText>
          </View>
        </Notice>
      )}
      {timing !== null && (
        <AppText variant="caption" muted>
          {`${t('Analysis completed')}${t(' in ')}${timing.toFixed(1)}${t(' s')}`}
        </AppText>
      )}
      {error && (
        <Notice tone="danger">
          <View style={{ gap: 6 }}>
            <AppText variant="caption" color={colors.errorText}>
              {error}
            </AppText>
            {active && <TextLink title="Refresh current server state" onPress={() => void verify().catch(() => {})} />}
          </View>
        </Notice>
      )}

      <CarePanel />
    </Screen>
  );
}

export default function Scan() {
  return (
    <NeedsServer title="Prescription analysis">
      <ScanContent />
    </NeedsServer>
  );
}
