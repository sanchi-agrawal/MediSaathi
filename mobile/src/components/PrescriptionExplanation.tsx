// The website's PrescriptionExplanation (collapsed "OCR technical details and
// confirmed source summary"): explanation language English / हिन्दी /
// Hinglish, then the server's explanation of the confirmed text as returned.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { userMessage } from '@/api/errors';
import { explainPrescription, type ExplanationLanguage, type ExplanationPayload, type MedicineRecord, type MedicineSnapshot } from '@/api/prescriptions';
import { translate, translateReason, useLanguage } from '@/i18n';
import { useTheme } from '@/theme';
import { ChipGroup } from './form';
import { Icon } from './Icon';
import { AppText, Button, IconBadge, LoadingRow, Notice, Panel } from './ui';

const COPY: Record<ExplanationLanguage, Record<'title' | 'help' | 'action' | 'prerequisite' | 'summary' | 'medicine' | 'warnings' | 'unconfirmed' | 'unknown' | 'loading' | 'original', string>> = {
  en: {
    title: 'Understanding, in your words.',
    help: 'Only confirmed source text is explained. Names, numbers and units stay unchanged; missing information is not inferred.',
    action: 'Explain confirmed medicines',
    prerequisite: 'Review → Save → Explicitly confirm → Explain. Confirm medicines first to load the selected language.',
    summary: 'Your confirmed prescription summary',
    medicine: 'Medicine',
    warnings: 'Warnings and unknown values',
    unconfirmed: 'This section is not confirmed and is excluded from the summary.',
    unknown: 'Unknown / not recorded',
    loading: 'Loading confirmed explanation…',
    original: 'Original confirmed text',
  },
  hi: {
    title: 'अपनी भाषा में समझें',
    help: 'केवल पुष्टि किए गए मूल पाठ की व्याख्या होती है। नाम, संख्याएँ और इकाइयाँ अपरिवर्तित हैं; अज्ञात जानकारी का अनुमान नहीं लगाया जाता।',
    action: 'पुष्टि की गई दवाओं की व्याख्या देखें',
    prerequisite: 'समीक्षा → सहेजें → स्पष्ट पुष्टि → व्याख्या। चुनी हुई भाषा के लिए पहले दवाओं की पुष्टि करें।',
    summary: 'आपके पुष्टि किए गए पर्चे का सारांश',
    medicine: 'दवा',
    warnings: 'चेतावनियाँ और अज्ञात जानकारी',
    unconfirmed: 'इस अनुभाग की पुष्टि नहीं हुई है; इसे सारांश में शामिल नहीं किया गया है।',
    unknown: 'अज्ञात / दर्ज नहीं है',
    loading: 'पुष्टि किए गए पाठ की व्याख्या लोड हो रही है…',
    original: 'पुष्टि किया गया मूल पाठ',
  },
  hinglish: {
    title: 'Apni bhasha mein samjhein',
    help: 'Sirf confirmed source text explain hota hai. Naam, numbers aur units waise hi rehte hain; missing jaankari assume nahi hoti.',
    action: 'Confirmed dawaon ki explanation dekhein',
    prerequisite: 'Review → Save → Explicit confirm → Explain. Chuni hui bhasha ke liye pehle medicines confirm karein.',
    summary: 'Aapke confirmed prescription ka saar',
    medicine: 'Dawa',
    warnings: 'Warnings aur unknown jaankari',
    unconfirmed: 'Yeh section confirmed nahi hai; summary mein shamil nahi kiya gaya.',
    unknown: 'Maloom nahi / record mein nahi hai',
    loading: 'Confirmed explanation load ho rahi hai…',
    original: 'Original confirmed text',
  },
};

export function PrescriptionExplanation({ source, records }: { source: MedicineSnapshot; records: MedicineRecord[] }) {
  const { colors } = useTheme();
  const { t, language: ui } = useLanguage();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<ExplanationLanguage>(ui);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<ExplanationPayload | null>(null);
  const copy = COPY[language];
  const confirmed = source.confirmed;
  const current = shown?.language === language ? shown : null;

  async function explain() {
    setBusy(true);
    setError(null);
    setShown(null);
    try {
      setShown(await explainPrescription(source, language));
    } catch (e) {
      setError(translate(userMessage(e)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
        <Icon name={open ? 'chevron-down' : 'chevron-forward'} size={16} color={colors.link} />
        <AppText variant="label" color={colors.link} style={{ flex: 1 }}>
          {t('OCR technical details and confirmed source summary')}
        </AppText>
      </Pressable>
      {open && (
        <>
          <Panel>
            <IconBadge icon="languages" />
            <AppText variant="heading">{copy.title}</AppText>
            <AppText variant="caption" muted>
              {copy.help}
            </AppText>
            <ChipGroup<ExplanationLanguage>
              label="Explanation language"
              translateOptions={false}
              options={[
                { value: 'en', label: 'English' },
                { value: 'hi', label: 'हिन्दी' },
                { value: 'hinglish', label: 'Hinglish' },
              ]}
              value={language}
              onChange={(l) => {
                setLanguage(l);
                setShown(null);
              }}
            />
            <Button variant="secondary" title={copy.action} disabled={busy || !confirmed} onPress={() => void explain()} />
            <AppText variant="caption" muted>
              {copy.prerequisite}
            </AppText>
            <AppText variant="micro" muted>
              ENGLISH · हिन्दी · HINGLISH
            </AppText>
          </Panel>
          {busy && <LoadingRow text={copy.loading} />}
          {error && <Notice tone="danger">{error}</Notice>}
          {current && (
            <Panel accessibilityLabel={t('Confirmed medicine explanation')}>
              <AppText variant="heading">{current.summary?.title ?? copy.summary}</AppText>
              <AppText variant="caption" muted>
                {current.notice}
              </AppText>
              {current.summary && (
                <AppText variant="caption" muted>
                  {current.summary.notice}
                </AppText>
              )}
              <AppText variant="caption">{`${copy.medicine}: ${current.medicines.length}`}</AppText>
              {current.status === 'empty' && <Notice>{copy.unknown}</Notice>}
              {current.medicines.map((m) => (
                <View key={m.record_index} style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderColor: colors.border }}>
                  <AppText variant="subheading">{`${copy.medicine} ${m.record_index + 1} · ${records[m.record_index]?.name ?? copy.unknown}`}</AppText>
                  <AppText variant="micro" muted>
                    {copy.original}
                  </AppText>
                  <AppText variant="caption">{records[m.record_index]?.raw_text ?? copy.unknown}</AppText>
                  {m.fields.map((f) => (
                    <AppText key={f.field} variant="caption">
                      {f.text}
                    </AppText>
                  ))}
                  {m.glossary && <Notice>{m.glossary.text}</Notice>}
                </View>
              ))}
              {current.issues.length > 0 && (
                <View style={{ gap: 4 }}>
                  <AppText variant="label">{copy.warnings}</AppText>
                  {current.issues.map((issue, i) => (
                    <AppText key={i} variant="caption">
                      {issue.text}
                    </AppText>
                  ))}
                </View>
              )}
              {current.summary?.sections.instructions && (
                <View style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderColor: colors.border }}>
                  <AppText variant="subheading">{current.summary.sections.instructions.title}</AppText>
                  {!current.summary.sections.instructions.confirmed ? (
                    <AppText variant="caption" muted>
                      {copy.unconfirmed}
                    </AppText>
                  ) : current.summary.sections.instructions.records.length === 0 ? (
                    <AppText variant="caption" muted>
                      {copy.unknown}
                    </AppText>
                  ) : (
                    current.summary.sections.instructions.records.map((r) => (
                      <View key={r.record_id} style={{ gap: 4 }}>
                        <AppText variant="micro" muted>
                          {copy.original}
                        </AppText>
                        <AppText variant="caption">{r.original_text ?? copy.unknown}</AppText>
                        {r.fields.map((f) => (
                          <AppText key={f.field} variant="caption">
                            {f.text}
                          </AppText>
                        ))}
                        <AppText variant="caption" muted>
                          {`${copy.warnings}: ${r.uncertainty_reasons.map(translateReason).join(', ') || '—'} · ${t(String(r.needs_review))}`}
                        </AppText>
                      </View>
                    ))
                  )}
                </View>
              )}
            </Panel>
          )}
        </>
      )}
    </View>
  );
}
