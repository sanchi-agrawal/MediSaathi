// The website's PatientMedicineExplanation, one card per confirmed medicine:
// "Explain Medicine", the server's sections and reference links as returned,
// and the prescription's own text kept separate. Only for confirmed
// medicines. If the server says identity_uncertain, only that is shown.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { ApiError, userMessage } from '@/api/errors';
import { getMedicineInfo, type MedicineInfo } from '@/api/medicineInfo';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Button, EmptyState, LoadingRow, Notice, Panel, Screen, TextLink } from '@/components/ui';
import { translate, translateError, useLanguage, type Language } from '@/i18n';
import { httpsHost } from '@/lib/links';
import { usePrescription } from '@/state/prescription';
import { useTheme } from '@/theme';

/** The website's section labels. */
const LABELS: Record<string, string> = {
  what: 'What this medicine is',
  uses: 'Common uses',
  benefits: 'Benefits',
  works: 'How it works',
  side_effects: 'Common side effects',
  precautions: 'Important precautions',
  urgent_signs: 'Serious warning signs',
};

function errorText(e: unknown) {
  if (e instanceof ApiError && !['network_error', 'timeout', 'server_waking', 'session_expired', 'invalid_response'].includes(e.category)) {
    return translateError(e.category, e.message);
  }
  return translate(userMessage(e));
}

function InfoBody({ info, name }: { info: MedicineInfo; name: string }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  if (info.status === 'identity_uncertain') {
    return (
      <Notice tone="warning">
        {t('Medicine identity or composition could not be verified. Check the packaging with a pharmacist; no drug-specific claims were generated.')}
      </Notice>
    );
  }
  const own = info.prescription?.confirmed_linked_instruction?.raw_text || info.prescription?.original_medicine_text;
  return (
    <View style={{ gap: 12 }} accessibilityLabel={t('Medicine information for {0}', [name])}>
      <AppText variant="caption">
        <AppText variant="label">{`${t('Active ingredient — reference match')}: `}</AppText>
        {info.ingredient}
      </AppText>
      <AppText variant="caption" muted>
        {t('Reference matching does not verify your physical medicine pack. General information is not your diagnosis or a treatment recommendation.')}
      </AppText>
      {info.sections.map((s) => (
        <View
          key={s.key}
          style={{
            gap: 4,
            padding: 14,
            borderRadius: 9,
            borderWidth: 1,
            borderColor: s.key === 'urgent_signs' ? colors.errorBorder : colors.border,
            backgroundColor: s.key === 'urgent_signs' ? colors.errorBg : colors.surfaceMuted,
          }}>
          <AppText variant="label" color={s.key === 'urgent_signs' ? colors.errorText : colors.text}>
            {t(LABELS[s.key] ?? 'Medicine information')}
          </AppText>
          {/* Server text, shown as returned in the requested language. */}
          <AppText variant="caption">{s.text}</AppText>
        </View>
      ))}
      <AppText variant="caption" muted>
        {t('This is a short overview, not a complete leaflet. Ask a clinician about pregnancy, children, interactions or symptoms that concern you.')}
      </AppText>
      <View style={{ gap: 2 }}>
        <AppText variant="label">{t('Trusted reference sources')}</AppText>
        {info.sources.map((url, i) =>
          httpsHost(url) ? (
            <TextLink key={url} title={`${t('Reference {0}', [i + 1])} · ${httpsHost(url)}`} icon="open-outline" onPress={() => void Linking.openURL(url)} />
          ) : null,
        )}
      </View>
      <View style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderColor: colors.border }}>
        <AppText variant="label">{t('Your extracted prescription instructions — separate from general information')}</AppText>
        <AppText variant="caption" muted>
          {own || t('Unknown / not recorded')}
        </AppText>
        {!info.prescription?.confirmed_linked_instruction && (
          <AppText variant="caption" muted>
            {t('No separately confirmed instruction link is available. The original confirmed medicine text is shown without adding instructions.')}
          </AppText>
        )}
      </View>
    </View>
  );
}

type Entry = { busy: boolean; info: Partial<Record<Language, MedicineInfo>>; error: string | null; open: boolean };

function Content() {
  const { medicines, expired, verify } = usePrescription();
  const { t, language } = useLanguage();
  const { index } = useLocalSearchParams<{ index?: string }>();
  const [entries, setEntries] = useState<Record<number, Entry>>({});

  if (expired || !medicines?.confirmed || !medicines.records?.length) {
    return (
      <Screen>
        <EmptyState icon="information-circle" title="Confirm a prescription first" message="Confirm your medicine review before requesting general medicine information.">
          <Button title="Open prescription analysis" icon="file-scan" onPress={() => router.navigate('/scan')} />
        </EmptyState>
      </Screen>
    );
  }
  const snapshot = medicines;
  const focus = index !== undefined ? Number(index) : null;

  async function show(i: number) {
    const entry = entries[i];
    if (entry?.info[language]) {
      setEntries((p) => ({ ...p, [i]: { ...entry, open: !entry.open } }));
      return;
    }
    setEntries((p) => ({ ...p, [i]: { busy: true, info: entry?.info ?? {}, error: null, open: false } }));
    try {
      const info = await getMedicineInfo(snapshot, i, language);
      setEntries((p) => ({ ...p, [i]: { busy: false, info: { ...p[i]?.info, [language]: info }, error: null, open: true } }));
    } catch (e) {
      // The server may have dropped the prescription (30-minute limit): re-check.
      if (e instanceof ApiError && e.category === 'stale_result') await verify().catch(() => {});
      setEntries((p) => ({ ...p, [i]: { busy: false, info: p[i]?.info ?? {}, error: errorText(e), open: false } }));
    }
  }

  return (
    <Screen>
      <Notice title="Information, not medical advice">
        General facts from reviewed sources. They are not your diagnosis or a treatment recommendation, and do not replace your doctor or pharmacist.
      </Notice>
      {snapshot.records!.map((med, i) => {
        const entry = entries[i];
        const name = med.name || t('Unknown medicine');
        const shown = entry?.info[language];
        return (
          <Panel key={i} style={focus === i ? { borderWidth: 2 } : undefined}>
            {/* Medicine names are source data: never translated. */}
            <AppText variant="heading">{`${name}${med.strength ? ` ${med.strength}` : ''}`}</AppText>
            <Button
              variant="secondary"
              title={entry?.busy ? 'Generating medicine information…' : entry?.open && shown ? 'Close explanation' : 'Explain Medicine'}
              disabled={entry?.busy}
              onPress={() => void show(i)}
            />
            {entry?.busy && <LoadingRow text="Generating medicine information…" />}
            {entry?.error && <Notice tone="danger">{entry.error}</Notice>}
            {entry?.open && shown && <InfoBody info={shown} name={name} />}
          </Panel>
        );
      })}
    </Screen>
  );
}

export default function MedicineInfoScreen() {
  return (
    <NeedsServer title="Medicine information">
      <Content />
    </NeedsServer>
  );
}
