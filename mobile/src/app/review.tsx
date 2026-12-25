import { router } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';

import { ApiError, userMessage } from '@/api/errors';
import type { InstructionSnapshot, MedicineForm, MedicineRecord, MedicineSnapshot, ReviewRequirement } from '@/api/prescriptions';
import { Checkbox, ChipGroup, TextField } from '@/components/form';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Button, Card, EmptyState, Notice, Screen } from '@/components/ui';
import { useAuth } from '@/state/auth';
import { usePrescription } from '@/state/prescription';
import { radius, spacing, useTheme } from '@/theme';

const FIELD_LABEL: Record<string, string> = {
  raw_text: 'written text',
  name: 'medicine name',
  salt: 'ingredient',
  strength: 'strength',
  form: 'form',
  frequency_pattern: 'how often',
  duration_days: 'duration',
  timing: 'when to take',
};
const label = (fields: string[]) => fields.map((f) => FIELD_LABEL[f] ?? f).join(', ');

type FormChoice = MedicineForm | 'unknown';
const FORM_OPTIONS: { value: FormChoice; label: string }[] = [
  { value: 'tablet', label: 'Tablet' },
  { value: 'capsule', label: 'Capsule' },
  { value: 'syrup', label: 'Syrup' },
  { value: 'drops', label: 'Drops' },
  { value: 'unknown', label: 'Not sure' },
];

type TextKey = 'name' | 'salt' | 'strength' | 'frequency_pattern' | 'timing';

function ReviewContent() {
  const { medicines, instructions, active, expired, retryReading, clear } = usePrescription();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (expired || !medicines) {
    return (
      <Screen>
        <EmptyState
          icon="time"
          title="Prescription no longer available"
          message="The server keeps an uploaded prescription for at most 30 minutes, and loses it if it restarts. Please upload it again.">
          <Button
            title="Upload again"
            icon="camera"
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
    return (
      <Screen>
        <Notice tone="danger" title="The prescription could not be read">
          {medicines.error?.message ?? 'Reading did not finish.'}
        </Notice>
        {error && <Notice tone="danger">{error}</Notice>}
        <Button
          title="Try reading again"
          icon="refresh"
          loading={busy}
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await retryReading();
            } catch (e) {
              setError(userMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        />
        <Button title="Use a different photo" variant="ghost" onPress={() => { clear(); router.back(); }} />
      </Screen>
    );
  }

  // Keyed by revision: a new server revision resets the editable draft.
  return <ReviewForm key={medicines.revision} medicines={medicines} instructions={instructions} imageUri={active?.imageUri ?? null} />;
}

function ReviewForm({
  medicines,
  instructions,
  imageUri,
}: {
  medicines: MedicineSnapshot;
  instructions: InstructionSnapshot | null;
  imageUri: string | null;
}) {
  const { saveAndConfirm, clear } = usePrescription();
  const { colors } = useTheme();
  const [records, setRecords] = useState<MedicineRecord[]>(() => medicines.records ?? []);
  const [durations, setDurations] = useState<string[]>(() => (medicines.records ?? []).map((r) => (r.duration_days ? String(r.duration_days) : '')));
  const [dirty, setDirty] = useState(false);
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; gone: boolean } | null>(null);

  const confirmed = medicines.confirmed && !dirty;
  const durationErrors = durations.map((d) => (d.trim() === '' || /^[1-9]\d{0,2}$/.test(d.trim()) ? null : 'Enter whole days, e.g. 5'));

  function edit(index: number, patch: Partial<MedicineRecord>) {
    // Like the website: any edit keeps the record flagged for review.
    setRecords((list) => list.map((r, i) => (i === index ? { ...r, ...patch, needs_review: true } : r)));
    setDirty(true);
    setAck(false);
  }

  function editText(index: number, key: TextKey, value: string) {
    edit(index, { [key]: value.trim() === '' ? null : value });
  }

  function editDuration(index: number, value: string) {
    setDurations((list) => list.map((d, i) => (i === index ? value : d)));
    const trimmed = value.trim();
    edit(index, { duration_days: /^[1-9]\d{0,2}$/.test(trimmed) ? Number(trimmed) : null });
  }

  async function confirm() {
    setError(null);
    setBusy(true);
    try {
      // Trim text at the end so typing spaces doesn't fight the user.
      const clean = records.map((r) => ({
        ...r,
        name: r.name?.trim() || null,
        salt: r.salt?.trim() || null,
        strength: r.strength?.trim() || null,
        frequency_pattern: r.frequency_pattern?.trim() || null,
        timing: r.timing?.trim() || null,
      }));
      await saveAndConfirm(clean);
      setDirty(false);
    } catch (e) {
      setError({ message: userMessage(e), gone: e instanceof ApiError && e.category === 'workspace_expired' });
    } finally {
      setBusy(false);
    }
  }

  const requirements = new Map<number, ReviewRequirement>((medicines.review_requirements ?? []).map((r) => [r.record_index, r]));
  const directions = instructions?.payload?.instructions ?? [];

  if (records.length === 0) {
    return (
      <Screen>
        <EmptyState icon="document-text" title="No medicines found" message="The AI didn't find any medicines on this photo. Try a clearer, well-lit photo of the whole prescription.">
          <Button title="Use a different photo" onPress={() => { clear(); router.back(); }} />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen>
      {imageUri && (
        <Image
          source={{ uri: imageUri }}
          style={{ width: '100%', height: 220, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }}
          resizeMode="contain"
          accessibilityLabel="Your prescription photo"
        />
      )}

      {confirmed ? (
        <>
          <Notice tone="success" title="Medicines confirmed">
            Add them to your planner to get reminders. You will choose the dose and times for each one.
          </Notice>
          <Button title="Add medicines to planner" icon="calendar" onPress={() => router.navigate('/planner')} />
          <Button title="Medicine information" icon="information-circle" variant="secondary" onPress={() => router.push('/medicine-info')} />
        </>
      ) : (
        <Notice tone="info" title="Check each medicine against your prescription">
          {"Fix anything the AI got wrong. Leave a field empty if it isn't written on the prescription. Don't guess."}
        </Notice>
      )}

      {records.map((record, index) => {
        const req = requirements.get(index);
        return (
          <Card key={index}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <AppText variant="heading">Medicine {index + 1}</AppText>
              {record.needs_review && (
                <AppText variant="caption" color={colors.warning}>Check carefully</AppText>
              )}
            </View>

            <View style={{ backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: spacing.md, gap: 2 }}>
              <AppText variant="caption" muted>As written on the prescription</AppText>
              <AppText>{record.raw_text ?? 'Not readable'}</AppText>
            </View>

            {req && (req.missing_fields.length > 0 || req.unsupported_fields.length > 0 || req.confidence_state === 'low') && (
              <Notice tone="warning">
                <View style={{ gap: 2 }}>
                  {req.confidence_state === 'low' && <AppText variant="caption">The AI was unsure about this line.</AppText>}
                  {req.missing_fields.length > 0 && <AppText variant="caption">Not found: {label(req.missing_fields)}.</AppText>}
                  {req.unsupported_fields.length > 0 && (
                    <AppText variant="caption">Not in the written line above, please verify: {label(req.unsupported_fields)}.</AppText>
                  )}
                </View>
              </Notice>
            )}

            <TextField label="Medicine name" value={record.name ?? ''} onChangeText={(v) => editText(index, 'name', v)} />
            <TextField label="Strength" value={record.strength ?? ''} onChangeText={(v) => editText(index, 'strength', v)} placeholder="e.g. 500 mg" />
            <TextField label="Ingredient (salt)" value={record.salt ?? ''} onChangeText={(v) => editText(index, 'salt', v)} placeholder="If printed" />
            <ChipGroup<FormChoice>
              label="Form"
              options={FORM_OPTIONS}
              value={record.form ?? 'unknown'}
              onChange={(v) => edit(index, { form: v === 'unknown' ? null : v })}
            />
            <TextField
              label="How often (as written)"
              value={record.frequency_pattern ?? ''}
              onChangeText={(v) => editText(index, 'frequency_pattern', v)}
              placeholder="e.g. 1-0-1"
            />
            <TextField
              label="Duration (days)"
              value={durations[index]}
              onChangeText={(v) => editDuration(index, v)}
              keyboardType="number-pad"
              error={durationErrors[index]}
            />
            <TextField label="When to take" value={record.timing ?? ''} onChangeText={(v) => editText(index, 'timing', v)} placeholder="e.g. after food" />
          </Card>
        );
      })}

      {directions.length > 0 && (
        <Card>
          <AppText variant="heading">Directions as written</AppText>
          <AppText variant="caption" muted>Read separately from the medicines. Compare them with your prescription.</AppText>
          {directions.map((d) => (
            <View key={d.instruction_id} style={{ gap: 2, paddingVertical: spacing.xs }}>
              <AppText>{d.raw_text ?? 'Not readable'}</AppText>
              {d.needs_review && <AppText variant="caption" color={colors.warning}>Some details are unclear: check the dose with your doctor or pharmacist.</AppText>}
            </View>
          ))}
        </Card>
      )}
      {instructions?.status === 'failed' && <Notice tone="warning">The directions could not be read. You can still confirm the medicines.</Notice>}

      {!confirmed && (
        <Card>
          <Checkbox checked={ack} onChange={setAck} label="I have checked these medicines against my prescription." />
          <Button
            title={medicines.confirmed ? 'Save changes and confirm again' : 'Confirm medicines'}
            icon="checkmark-circle"
            loading={busy}
            disabled={!ack || durationErrors.some(Boolean)}
            onPress={() => void confirm()}
          />
          <AppText variant="caption" muted>{"Confirming does not make uncertain details certain. Always follow your doctor's instructions."}</AppText>
        </Card>
      )}

      {error && (
        <Notice tone="danger">
          <AppText variant="caption">{error.message}</AppText>
          {error.gone && <Button title="Upload again" variant="ghost" onPress={() => { clear(); router.back(); }} />}
        </Notice>
      )}

      {confirmed && <Button title="Scan another prescription" variant="secondary" icon="scan" onPress={() => { clear(); router.back(); }} />}
    </Screen>
  );
}

export default function Review() {
  const { session } = useAuth();
  if (session !== 'active') {
    return (
      <Screen>
        <NeedsServer>{null}</NeedsServer>
      </Screen>
    );
  }
  return <ReviewContent />;
}
