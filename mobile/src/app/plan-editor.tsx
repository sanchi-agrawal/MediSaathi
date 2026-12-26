import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Checkbox, ChipGroup, TextField } from '@/components/form';
import { AppText, Button, Card, EmptyState, Notice, Screen } from '@/components/ui';
import { formatDate, formatTime } from '@/lib/format';
import { addDays, lastDate, toDateString, UNITS, type Plan, type PlanSource, type Unit } from '@/lib/planner';
import { usePlanner } from '@/state/planner';
import { usePrescription } from '@/state/prescription';
import { translate, useLanguage } from '@/i18n';
import { radius, spacing, TOUCH_TARGET, useTheme } from '@/theme';
import { manualUnitHindi } from '@/web/i18n/manualPlannerHindi';
import { Icon } from '@/components/Icon';

type Prefillable = 'name' | 'strength' | 'days';
const PREFILL_LABEL: Record<Prefillable, string> = { name: 'medicine name', strength: 'strength', days: 'duration' };

export default function PlanEditor() {
  const { id, record } = useLocalSearchParams<{ id?: string; record?: string }>();
  const { plans } = usePlanner();
  const { medicines } = usePrescription();

  const existing = id ? plans.find((p) => p.id === id) : undefined;
  const index = record !== undefined ? Number(record) : NaN;
  const rec = Number.isInteger(index) && medicines?.confirmed ? medicines.records?.[index] : undefined;

  if (id && !existing) return <Missing message="This plan no longer exists." />;
  if (record !== undefined && (!rec || !medicines)) {
    return <Missing message="This medicine is no longer available. Confirm your prescription again, or add the medicine manually." />;
  }

  const source: PlanSource | null = existing
    ? existing.source
    : rec && medicines
      ? {
          analysisId: medicines.analysis_id,
          recordIndex: index,
          writtenLine: rec.raw_text,
          writtenPattern: rec.frequency_pattern,
          writtenTiming: rec.timing,
        }
      : null;

  return (
    <EditorForm
      existing={existing}
      source={source}
      prefill={rec ? { name: rec.name, strength: rec.strength, days: rec.duration_days } : null}
    />
  );
}

function Missing({ message }: { message: string }) {
  return (
    <Screen>
      <Stack.Screen options={{ title: translate('Add a medicine') }} />
      <EmptyState icon="alert-circle" title="Not available" message={message}>
        <Button title="Back to planner" onPress={() => router.back()} />
      </EmptyState>
    </Screen>
  );
}

function EditorForm({
  existing,
  source,
  prefill,
}: {
  existing?: Plan;
  source: PlanSource | null;
  prefill: { name: string | null; strength: string | null; days: number | null } | null;
}) {
  const { savePlan } = usePlanner();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const unitLabel = (u: string) => (language === 'hi' ? (manualUnitHindi[u] ?? u) : u);
  // Pre-filled from the prescription: name, strength and duration only.
  // Dose amount, unit, times and start date always start empty.
  const [name, setName] = useState(existing?.name ?? prefill?.name ?? '');
  const [strength, setStrength] = useState(existing?.strength ?? prefill?.strength ?? '');
  const [daysText, setDaysText] = useState(existing ? String(existing.days) : prefill?.days ? String(prefill.days) : '');
  const [doseText, setDoseText] = useState(existing ? String(existing.doseAmount) : '');
  const [unit, setUnit] = useState<Unit | null>(existing?.doseUnit ?? null);
  const [times, setTimes] = useState<string[]>(existing?.times ?? []);
  const [startDate, setStartDate] = useState<string | null>(existing?.startDate ?? null);
  const [confirmed, setConfirmed] = useState<Record<Prefillable, boolean>>({ name: false, strength: false, days: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current: Record<Prefillable, string> = { name: name.trim(), strength: strength.trim(), days: daysText.trim() };
  /** A field still shows the prescription's value, untouched: it needs an explicit confirmation. */
  const fromPrescription = (field: Prefillable) => {
    const value = prefill?.[field];
    return value !== null && value !== undefined && String(value) === current[field];
  };

  const dose = Number(doseText.replace(',', '.'));
  const doseOk = /^\d+([.,]\d{1,2})?$/.test(doseText.trim()) && dose > 0 && dose <= 1000;
  const days = Number(daysText);
  const daysOk = /^[1-9]\d{0,2}$/.test(daysText.trim()) && days <= 366;

  const missing: string[] = [];
  if (!name.trim()) missing.push('medicine name');
  if (!doseOk) missing.push('dose amount');
  if (!unit) missing.push('unit');
  if (times.length === 0) missing.push('at least one reminder time');
  if (!startDate) missing.push('start date');
  if (!daysOk) missing.push('duration (1 to 366 days)');
  (['name', 'strength', 'days'] as const).forEach((f) => {
    if (fromPrescription(f) && !confirmed[f]) missing.push(`confirm the ${PREFILL_LABEL[f]}`);
  });

  function pickTime() {
    DateTimePickerAndroid.open({
      value: new Date(),
      mode: 'time',
      onChange: (event, date) => {
        if (event.type !== 'set' || !date) return;
        const value = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
        setTimes((list) => [...new Set([...list, value])].sort().slice(0, 12));
      },
    });
  }

  function pickDate() {
    DateTimePickerAndroid.open({
      value: startDate ? new Date(`${startDate}T12:00:00`) : new Date(),
      mode: 'date',
      onChange: (event, date) => {
        if (event.type === 'set' && date) setStartDate(toDateString(date));
      },
    });
  }

  async function save() {
    if (missing.length || !unit || !startDate) return;
    setSaving(true);
    setError(null);
    try {
      await savePlan({
        id: existing?.id ?? `plan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        strength: strength.trim() || null,
        doseAmount: dose,
        doseUnit: unit,
        times,
        startDate,
        days,
        source,
        createdAt: existing?.createdAt ?? Date.now(),
      });
      router.back();
    } catch (e) {
      setError(translate(e instanceof Error ? e.message : 'The plan could not be saved.'));
      setSaving(false);
    }
  }

  const today = toDateString(new Date());
  const prescriptionTag = (field: Prefillable) =>
    fromPrescription(field) ? (
      <View style={{ gap: spacing.xs }}>
        <AppText variant="caption" color={colors.blue}>{t('From your prescription')}</AppText>
        <Checkbox
          checked={confirmed[field]}
          onChange={(v) => setConfirmed((c) => ({ ...c, [field]: v }))}
          label={translate(`This ${PREFILL_LABEL[field]} matches my prescription`)}
        />
      </View>
    ) : null;

  return (
    <Screen>
      <Stack.Screen options={{ title: translate(existing ? 'Edit manual schedule' : 'Add a medicine') }} />
      <Notice>{"Demo planner — follow your clinician's instructions"}</Notice>

      {prefill && (
        <Notice tone="info">
          Name, strength and duration are copied from your confirmed prescription. Check each one. You choose the dose and reminder times.
        </Notice>
      )}

      <Card>
        <TextField label="Medicine name" value={name} onChangeText={setName} maxLength={100} />
        {prescriptionTag('name')}
        <TextField label="Strength (optional)" value={strength} onChangeText={setStrength} placeholder={t('e.g. 500 mg')} maxLength={50} />
        {prescriptionTag('strength')}
      </Card>

      <Card>
        <TextField label="Quantity per dose" value={doseText} onChangeText={setDoseText} keyboardType="decimal-pad" />
        <ChipGroup<Unit | ''>
          label="Unit"
          translateOptions={false}
          options={UNITS.map((u) => ({ value: u, label: unitLabel(u) }))}
          value={unit ?? ''}
          onChange={(v) => setUnit(v || null)}
        />
      </Card>

      <Card>
        <AppText variant="subheading">{t('Preferred daily times')}</AppText>
        <AppText variant="caption" muted>
          {t('One event is created for each time you enter, on every day of the course. These are your entries, not prescribed recommendations.')}
        </AppText>
        {source && (source.writtenPattern || source.writtenTiming || source.writtenLine) && (
          <View style={{ backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: spacing.md, gap: 2 }}>
            <AppText variant="caption" muted>{t('As written on your prescription')}</AppText>
            {source.writtenLine && <AppText>{source.writtenLine}</AppText>}
            {source.writtenPattern && <AppText variant="label">{source.writtenPattern}</AppText>}
            {source.writtenTiming && <AppText>{source.writtenTiming}</AppText>}
            <AppText variant="caption" muted>
              {t('MediSaathi does not turn this into times. Choose the times your doctor or pharmacist told you.')}
            </AppText>
          </View>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {times.map((t) => (
            <Pressable
              key={t}
              onPress={() => setTimes((list) => list.filter((x) => x !== t))}
              accessibilityRole="button"
              accessibilityLabel={translate('Remove time {0}', [formatTime(t)])}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: TOUCH_TARGET, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.primarySoft }}>
              <AppText variant="label" color={colors.primary}>{formatTime(t)}</AppText>
              <Icon name="close" size={18} color={colors.primary} />
            </Pressable>
          ))}
        </View>
        <Button title="Add Time" icon="time" variant="secondary" onPress={pickTime} disabled={times.length >= 12} />
      </Card>

      <Card>
        <AppText variant="label">{t('Start date')}</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <Button title="Today" variant={startDate === today ? 'primary' : 'secondary'} onPress={() => setStartDate(today)} />
          <Button title="Tomorrow" variant={startDate === addDays(today, 1) ? 'primary' : 'secondary'} onPress={() => setStartDate(addDays(today, 1))} />
          <Button title="Pick a date" icon="calendar" variant="ghost" onPress={pickDate} />
        </View>
        <AppText muted>{startDate ? formatDate(startDate) : t('No start date chosen')}</AppText>
        <TextField label="Duration in days" value={daysText} onChangeText={setDaysText} keyboardType="number-pad" />
        {prescriptionTag('days')}
      </Card>

      {missing.length === 0 && unit && startDate ? (
        <Notice tone="success" title="Ready to schedule">
          {translate('{0} reminders: {1} at {2}, from {3} to {4}.', [days * times.length, `${dose} ${unitLabel(unit)}`, times.map(formatTime).join(', '), formatDate(startDate), formatDate(lastDate({ startDate, days }))])}
        </Notice>
      ) : (
        <Notice tone="warning" title="Still needed">{missing.map((m) => translate(m)).join(' · ')}</Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}

      <Button title="Generate Schedule" icon="checkmark" loading={saving} disabled={missing.length > 0} onPress={() => void save()} />
      {existing && <Button title="Cancel editing" variant="secondary" onPress={() => router.back()} />}
    </Screen>
  );
}
