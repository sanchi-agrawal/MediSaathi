// The website's "My medicines" page (CurrentWorkspace kind="medicines" +
// MedicineMatching): the current server workspace's medicine records, field
// by field, plus catalogue candidates once the medicines are confirmed.
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { userMessage } from '@/api/errors';
import { matchingApi, type Matches } from '@/api/matching';
import type { MedicineSnapshot } from '@/api/prescriptions';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Badge, Button, LoadingRow, Notice, PageHeading, Panel, Screen, TextLink } from '@/components/ui';
import { translate, translateReason, useLanguage } from '@/i18n';
import { usePrescription } from '@/state/prescription';
import { useTheme } from '@/theme';

export default function MyMedicines() {
  return (
    <NeedsServer title="My medicines">
      <Content />
    </NeedsServer>
  );
}

function Content() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { medicines, verify, expired } = usePrescription();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await verify();
    } catch (e) {
      setError(translate(userMessage(e)));
    } finally {
      setLoading(false);
    }
  }, [verify]);

  const data = medicines;
  return (
    <Screen>
      <PageHeading
        eyebrow="YOUR CURRENT SERVER WORKSPACE"
        title="My medicines"
        description="Restored from the current demo session. Navigation does not repeat OCR."
        action={<Badge tone="coral">Session only · no account history</Badge>}
      />
      <Notice>
        This is the current prescription, not a durable account archive. Server restart or session expiry removes it. Save reviewed changes before navigating.
      </Notice>
      <View style={{ gap: 10 }}>
        <Button variant="secondary" title="Continue review" onPress={() => router.navigate('/scan')} />
        <Button variant="secondary" title="Schedule" onPress={() => router.navigate('/planner')} />
        <Button variant="secondary" title="Refresh current records" disabled={loading} onPress={() => void refresh()} />
      </View>
      {loading && <LoadingRow text="Restoring current server records…" />}
      {error && <Notice tone="danger">{error}</Notice>}
      {expired && <Notice tone="warning">Your uploaded prescription is no longer on the server. The server keeps it for at most 30 minutes. Please upload it again.</Notice>}

      {!loading && !data && (
        <Panel>
          <AppText variant="heading">{t('No current prescription in this session')}</AppText>
          <AppText variant="caption" muted>
            {t('Upload a prescription or return to the same origin and valid demo session. No account data has been saved.')}
          </AppText>
        </Panel>
      )}

      {data && (
        <>
          <Badge tone={data.confirmed ? 'green' : 'muted'}>{data.confirmed ? 'Confirmed by server' : 'Review and confirmation required'}</Badge>
          {(data.records ?? []).map((r, i) => (
            <Panel key={i}>
              {/* Medicine names and OCR text are source data: never translated. */}
              <AppText variant="heading">{r.name ?? t('Unknown medicine')}</AppText>
              <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
                <AppText variant="caption" muted>
                  {data.original_records?.[i]?.raw_text ?? t('Unknown / not recorded')}
                </AppText>
              </View>
              {Object.entries(r).map(([field, value]) => (
                <View key={field} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 }}>
                  <AppText variant="caption" muted style={{ flexShrink: 0 }}>
                    {t(field.replaceAll('_', ' '))}
                  </AppText>
                  <AppText variant="caption" style={{ flex: 1, textAlign: 'right' }}>
                    {value === null ? t('Unknown / not recorded') : String(value)}
                  </AppText>
                </View>
              ))}
            </Panel>
          ))}
          {data.records?.length === 0 && (
            <AppText variant="caption" muted>
              {t('No extracted medicine records. Empty results are not extraction failures.')}
            </AppText>
          )}
          <Notice>
            Scheduling needs separately confirmed medicines and instructions, explicit association and plan approval. No schedule, matching, pricing or test recommendation is inferred here.
          </Notice>
          {data.confirmed && <MedicineMatching key={data.analysis_id + data.revision} source={data} />}
        </>
      )}
    </Screen>
  );
}

/** The website's MedicineMatching panel. */
function MedicineMatching({ source }: { source: MedicineSnapshot }) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const hi = language === 'hi';
  const [data, setData] = useState<Matches | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const lock = useRef(false);

  useEffect(() => {
    let live = true;
    const v = ++generation.current;
    matchingApi.current(source).then(
      (d) => live && v === generation.current && setData(d),
      () => live && v === generation.current && setError(t('Catalogue state unavailable. Use the button to try explicitly.')),
    );
    return () => {
      live = false;
    };
  }, [source, t]);

  async function run(action: () => Promise<Matches>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    const v = generation.current;
    try {
      const d = await action();
      if (v === generation.current) setData(d);
    } catch (e) {
      if (v === generation.current) {
        setData(null);
        setError(translate(userMessage(e)));
      }
    } finally {
      lock.current = false;
      if (v === generation.current) setBusy(false);
    }
  }

  return (
    <Panel accessibilityLabel={t('Medicine catalogue candidates')}>
      <AppText variant="heading">{hi ? 'दवा कैटलॉग के संभावित परिणाम' : 'Medicine catalogue candidates'}</AppText>
      <Notice>
        {(hi ? 'यह केवल संभावित पहचान है, दवा बदलने की अनुमति नहीं।' : 'Candidate identification only, not substitution approval.') +
          t(' Catalogue details are unverified examples. Missing salt, strength, form or release type requires professional review. Cheaper alternatives are disabled.')}
      </Notice>
      <Button
        variant="secondary"
        disabled={busy}
        title={busy ? 'Working…' : hi ? 'संभावित दवाएँ खोजें' : 'Find catalogue candidates'}
        onPress={() => void run(() => matchingApi.match(source))}
      />
      <TextLink title={hi ? 'मूल्य की उपलब्धता' : 'Check price availability'} onPress={() => router.push('/prices')} />
      {(source.records ?? []).map(
        (medicine, index) =>
          medicine.name && (
            <View key={index} style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <AppText variant="caption">{medicine.name} ·</AppText>
              <TextLink title="Compare Prices" onPress={() => router.push({ pathname: '/prices', params: { q: medicine.name ?? '' } })} />
            </View>
          ),
      )}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {data?.records.map((r) => (
        <View key={r.medicine_ref} style={{ paddingVertical: 12, borderTopWidth: 1, borderColor: colors.border, gap: 8 }}>
          <AppText variant="subheading">{r.name ?? t('Unknown medicine')}</AppText>
          <AppText variant="caption" muted>
            {t(r.message)}
          </AppText>
          {!r.candidates.length && (
            <AppText variant="caption" muted>
              {t('No compatible catalogue candidate. Unknown details remain unknown.')}
            </AppText>
          )}
          {r.candidates.map((c) => (
            <View key={c.candidate_id} style={{ gap: 6 }}>
              <AppText variant="caption">
                {c.name}
                {t(' · Salt: ')}
                {c.salt ?? t('Unknown')}
                {t(' · Strength: ')}
                {c.strength ?? t('Unknown')}
                {t(' · Form: ')}
                {c.form ?? t('Unknown')}
              </AppText>
              <AppText variant="caption" muted>
                {c.candidate_id}
                {t(' · Text similarity ')}
                {c.score}
                {t('/100 · Review: ')}
                {c.review_reasons.map(translateReason).join(', ') || t('Unverified catalogue identity')}
              </AppText>
              <Button
                small
                variant="secondary"
                disabled={busy || r.selected === c.candidate_id}
                title={r.selected === c.candidate_id ? 'Selected by user — identity still requires review' : 'Select this candidate'}
                onPress={() => void run(() => matchingApi.select(source, r.medicine_ref, c.candidate_id))}
              />
            </View>
          ))}
        </View>
      ))}
    </Panel>
  );
}
