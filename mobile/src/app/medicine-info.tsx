// General information about confirmed medicines, exactly as the server returns
// it: reviewed facts and source links, or "identity uncertain" and nothing else.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';

import { ApiError, userMessage } from '@/api/errors';
import { getMedicineInfo, type MedicineInfo } from '@/api/medicineInfo';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Button, Card, EmptyState, Notice, Screen } from '@/components/ui';
import { httpsHost } from '@/lib/links';
import { useAuth } from '@/state/auth';
import { usePrescription } from '@/state/prescription';
import { spacing, useTheme } from '@/theme';

const SECTION_LABEL: Record<string, string> = {
  what: 'What it is',
  uses: 'Common uses',
  benefits: 'How it can help',
  works: 'How it works',
  side_effects: 'Possible side effects',
  precautions: 'Precautions',
  urgent_signs: 'Get urgent help if',
};

function infoError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.category) {
      case 'provider_error':
      case 'network_error':
      case 'invalid_response':
        return "Medicine information couldn't be prepared right now. Please try again in a minute.";
      case 'quota_or_rate_limit':
        return 'The AI service is busy right now (usage limit reached). Please try again later.';
      case 'configuration_error':
        return "Medicine information isn't set up on this server.";
      case 'confirmation_required':
        return 'Confirm the prescription again to see medicine information.';
    }
  }
  return userMessage(error);
}

type Entry = { loading: boolean; info: MedicineInfo | null; error: string | null };

function InfoBody({ info }: { info: MedicineInfo }) {
  const { colors } = useTheme();
  if (info.status === 'identity_uncertain') {
    return (
      <Notice tone="warning" title="Identity not confirmed">
        MediSaathi could not confirm exactly which medicine this is, so it shows no information about it. Check the pack with a pharmacist.
      </Notice>
    );
  }
  return (
    <View style={{ gap: spacing.md }}>
      {info.ingredient && (
        <AppText variant="caption" muted>{`Matched to reference information for: ${info.ingredient}. This does not check your actual medicine pack.`}</AppText>
      )}
      {info.sections.map((section) =>
        section.key === 'urgent_signs' ? (
          <Notice key={section.key} tone="danger" title={SECTION_LABEL[section.key]}>
            {section.text}
          </Notice>
        ) : (
          <View key={section.key} style={{ gap: 2 }}>
            <AppText variant="label">{SECTION_LABEL[section.key] ?? 'Information'}</AppText>
            <AppText>{section.text}</AppText>
          </View>
        ),
      )}
      {info.sources.length > 0 && (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Sources</AppText>
          {info.sources.map((url, i) => {
            const host = httpsHost(url);
            if (!host) return null;
            return (
              <Button
                key={url}
                title={`Source ${i + 1}: ${host}`}
                icon="open-outline"
                variant="ghost"
                accessibilityHint="Opens the source website in your browser"
                onPress={() => void Linking.openURL(url)}
              />
            );
          })}
        </View>
      )}
      <AppText variant="caption" color={colors.textMuted}>
        A short overview, not a full leaflet. Ask a doctor or pharmacist about pregnancy, children, other medicines, or symptoms that worry you.
      </AppText>
    </View>
  );
}

function MedicineInfoContent() {
  const { medicines, expired, verify } = usePrescription();
  const { record } = useLocalSearchParams<{ record?: string }>();
  const [entries, setEntries] = useState<Record<number, Entry>>({});
  const { colors } = useTheme();

  if (expired || !medicines?.confirmed || !medicines.records?.length) {
    return (
      <EmptyState
        icon="information-circle"
        title="Confirm a prescription first"
        message="Medicine information is available only for medicines you have checked and confirmed from a scanned prescription.">
        <Button title="Scan a prescription" icon="scan" onPress={() => router.navigate('/scan')} />
      </EmptyState>
    );
  }
  const snapshot = medicines;

  async function load(index: number) {
    setEntries((prev) => ({ ...prev, [index]: { loading: true, info: null, error: null } }));
    try {
      const info = await getMedicineInfo(snapshot, index);
      setEntries((prev) => ({ ...prev, [index]: { loading: false, info, error: null } }));
    } catch (error) {
      // The server may have dropped the prescription (30-minute limit): re-check, which shows the expired state.
      if (error instanceof ApiError && error.category === 'stale_result') await verify().catch(() => {});
      setEntries((prev) => ({ ...prev, [index]: { loading: false, info: null, error: infoError(error) } }));
    }
  }

  const focus = record !== undefined ? Number(record) : null;
  return (
    <>
      <Notice tone="info" title="Information, not medical advice">
        General facts from reviewed sources. They are not your diagnosis or a treatment recommendation, and do not replace your doctor or pharmacist.
      </Notice>
      {snapshot.records!.map((med, index) => {
        const entry = entries[index];
        return (
          <Card key={index}>
            <AppText variant="heading">{`${med.name ?? 'Unnamed medicine'}${med.strength ? ` ${med.strength}` : ''}`}</AppText>
            {entry?.loading ? (
              <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }} accessibilityLiveRegion="polite">
                <ActivityIndicator color={colors.primary} />
                <AppText muted>Looking up information…</AppText>
              </View>
            ) : entry?.info ? (
              <InfoBody info={entry.info} />
            ) : (
              <>
                {entry?.error && <Notice tone="danger">{entry.error}</Notice>}
                <Button
                  title={entry?.error ? 'Try again' : 'Show information'}
                  icon={entry?.error ? 'refresh' : 'information-circle'}
                  variant={focus === index ? 'primary' : 'secondary'}
                  onPress={() => void load(index)}
                />
              </>
            )}
          </Card>
        );
      })}
    </>
  );
}

export default function MedicineInfoScreen() {
  const { session } = useAuth();
  return (
    <Screen>
      {session === 'active' ? <MedicineInfoContent /> : <NeedsServer>{null}</NeedsServer>}
    </Screen>
  );
}
