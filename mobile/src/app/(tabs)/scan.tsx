import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, View } from 'react-native';

import { userMessage } from '@/api/errors';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Button, Card, Notice, Screen } from '@/components/ui';
import { useAuth } from '@/state/auth';
import { usePrescription, WORKSPACE_TTL_MS, type ScanStep } from '@/state/prescription';
import { radius, spacing, useTheme } from '@/theme';

type Picked = { uri: string; width: number; height: number };

const STEP_TEXT: Record<ScanStep, string> = {
  preparing: 'Preparing your photo…',
  uploading: 'Uploading securely…',
  reading_medicines: 'Reading the medicines… (AI, usually 5 to 20 seconds)',
  reading_directions: 'Reading the directions…',
};

function minutesLeft(uploadedAt: number) {
  return Math.max(0, Math.floor((uploadedAt + WORKSPACE_TTL_MS - Date.now()) / 60_000));
}

function useElapsedSeconds(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => {
      clearInterval(timer);
      setSeconds(0);
    };
  }, [running]);
  return seconds;
}

function ScanContent() {
  const { active, medicines, expired, restoring, scan, clear } = usePrescription();
  const { colors } = useTheme();
  const [picked, setPicked] = useState<Picked | null>(null);
  const [step, setStep] = useState<ScanStep | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraDenied, setCameraDenied] = useState(false);
  const elapsed = useElapsedSeconds(step !== null);

  async function takePhoto() {
    setError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setCameraDenied(true);
      return;
    }
    setCameraDenied(false);
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled && result.assets[0]) setPicked(result.assets[0]);
  }

  async function chooseFromGallery() {
    setError(null);
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled && result.assets[0]) setPicked(result.assets[0]);
  }

  async function read() {
    if (!picked) return;
    setError(null);
    try {
      await scan(picked, setStep);
      setPicked(null);
      router.push('/review');
    } catch (e) {
      setError(userMessage(e));
    } finally {
      setStep(null);
    }
  }

  if (restoring) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
          <ActivityIndicator color={colors.primary} />
          <AppText muted>Checking your last prescription…</AppText>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppText variant="title">Scan a prescription</AppText>

      {expired && (
        <Notice tone="warning" title="Please upload your prescription again">
          The server keeps an uploaded prescription for at most 30 minutes, and loses it if it restarts. Your previous one is no longer there.
        </Notice>
      )}

      {active && medicines && !step && (
        <Card>
          <AppText variant="subheading">{medicines.confirmed ? 'Prescription confirmed' : 'Prescription waiting for your review'}</AppText>
          <AppText variant="caption" muted>
            {medicines.records?.length ?? 0} medicine(s) found. Kept on the server for up to {minutesLeft(active.uploadedAt)} more minutes.
          </AppText>
          <Button title={medicines.confirmed ? 'View medicines' : 'Continue review'} icon="arrow-forward" onPress={() => router.push('/review')} />
          <Button title="Scan a different prescription" variant="ghost" onPress={clear} />
        </Card>
      )}

      {!(active && medicines) && (
        <>
          {picked ? (
            <Image
              source={{ uri: picked.uri }}
              style={{ width: '100%', aspectRatio: picked.width && picked.height ? picked.width / picked.height : 3 / 4, maxHeight: 420, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }}
              resizeMode="contain"
              accessibilityLabel="Selected prescription photo"
            />
          ) : (
            <Card>
              <AppText variant="subheading">For the best result</AppText>
              <AppText variant="caption" muted>• Lay the prescription flat in good light{'\n'}• Fit the whole page in the photo{'\n'}• Avoid shadows and blur</AppText>
            </Card>
          )}

          {step ? (
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }} accessibilityLiveRegion="polite">
                <ActivityIndicator color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <AppText variant="label">{STEP_TEXT[step]}</AppText>
                  <AppText variant="caption" muted>{elapsed}s elapsed</AppText>
                </View>
              </View>
            </Card>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {picked && <Button title="Read prescription" icon="sparkles" onPress={() => void read()} />}
              <Button title={picked ? 'Retake photo' : 'Take a photo'} icon="camera" variant={picked ? 'secondary' : 'primary'} onPress={() => void takePhoto()} />
              <Button title="Choose from gallery" icon="images" variant="secondary" onPress={() => void chooseFromGallery()} />
            </View>
          )}

          {cameraDenied && (
            <Notice tone="warning" title="Camera permission needed">
              <AppText variant="caption">Allow camera access in Settings, or choose a photo from your gallery instead.</AppText>
              <Button title="Open settings" variant="ghost" onPress={() => void Linking.openSettings()} />
            </Notice>
          )}
        </>
      )}

      {error && <Notice tone="danger">{error}</Notice>}

      <Notice tone="info">Handwriting is hard to read, even for AI. You will check every medicine before it is used.</Notice>
    </Screen>
  );
}

export default function Scan() {
  const { session } = useAuth();
  if (session !== 'active') {
    return (
      <Screen>
        <NeedsServer title="Scan a prescription">{null}</NeedsServer>
      </Screen>
    );
  }
  return <ScanContent />;
}
