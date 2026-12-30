// Linking each confirmed medicine to its confirmed direction, and the server's
// planner pre-fill that the link unlocks.
//
// The medicines and the directions are read by separate AI calls, so their
// names rarely match exactly ("Dolo" vs "Tab Dolo 650") and the server will not
// guess which direction belongs to which medicine. The user picks; the server
// records the link. Only values literally written in the direction (dose,
// unit, duration) come back. Nothing here turns "1-0-1" into times.
import { apiRequest } from './client';
import { ApiError } from './errors';

const UNITS = ['tablet', 'capsule', 'mL', 'drop', 'dose'] as const;
export type PrefillUnit = (typeof UNITS)[number];

export interface PrefillMedicine {
  medicine_ref: string;
  name: string | null;
  quantity: number | null;
  unit: PrefillUnit | null;
  days: number | null;
  relationship: 'confirmed_link' | 'unique_reviewed_name' | null;
  instruction_id: string | null;
  /** Why a value is missing or uncertain, e.g. "dose_quantity", "instruction_uncertainty". */
  missing: string[];
}

export interface PlannerPrefill {
  analysis_id: string | null;
  medicines: PrefillMedicine[];
}

interface Binding {
  analysis_id: string;
  medicine_revision: string;
  instruction_revision: string;
  scheduling_revision: string;
}

/** The server numbers medicines from 1 in reading order. */
export const medicineRef = (index: number) => `medicine_${String(index + 1).padStart(3, '0')}`;

const invalid = () => new ApiError('invalid_response', 'The server sent planner data the app did not expect.');
const nullable = (v: unknown, ok: (x: unknown) => boolean) => v === null || ok(v);
const isText = (v: unknown) => typeof v === 'string' && v.length > 0;

function parsePrefill(value: unknown): PlannerPrefill {
  const v = value as { analysis_id?: unknown; medicines?: unknown };
  if (!v || typeof v !== 'object' || !nullable(v.analysis_id, isText) || !Array.isArray(v.medicines)) throw invalid();
  const medicines = v.medicines.map((raw): PrefillMedicine => {
    const m = raw as Record<string, unknown>;
    const ok =
      m &&
      isText(m.medicine_ref) &&
      nullable(m.name, (x) => typeof x === 'string') &&
      nullable(m.quantity, (x) => typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= 1000) &&
      nullable(m.unit, (x) => (UNITS as readonly unknown[]).includes(x)) &&
      nullable(m.days, (x) => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 366) &&
      nullable(m.relationship, (x) => x === 'confirmed_link' || x === 'unique_reviewed_name') &&
      nullable(m.instruction_id, isText) &&
      Array.isArray(m.missing) &&
      m.missing.every((x) => typeof x === 'string');
    if (!ok) throw invalid();
    return {
      medicine_ref: m.medicine_ref as string,
      name: m.name as string | null,
      quantity: m.quantity as number | null,
      unit: m.unit as PrefillUnit | null,
      days: m.days as number | null,
      relationship: m.relationship as PrefillMedicine['relationship'],
      instruction_id: m.instruction_id as string | null,
      missing: m.missing as string[],
    };
  });
  return { analysis_id: v.analysis_id as string | null, medicines };
}

function parseBinding(value: unknown): Binding {
  const v = value as Record<string, unknown>;
  if (!v || !['analysis_id', 'medicine_revision', 'instruction_revision', 'scheduling_revision'].every((k) => isText(v[k]))) throw invalid();
  // Only these four: the server rejects any extra field in the link request.
  return {
    analysis_id: v.analysis_id as string,
    medicine_revision: v.medicine_revision as string,
    instruction_revision: v.instruction_revision as string,
    scheduling_revision: v.scheduling_revision as string,
  };
}

export async function getPlannerPrefill(): Promise<PlannerPrefill> {
  return parsePrefill(await apiRequest('/api/planner/prescription'));
}

/** Records that `instructionId` is the direction for medicine number `index`. */
export async function linkDirection(analysisId: string, index: number, instructionId: string) {
  // Every link changes the revisions, so read them fresh each time.
  const binding = parseBinding(await apiRequest('/api/scheduling/current'));
  if (binding.analysis_id !== analysisId) throw new ApiError('stale_result', 'This prescription is no longer current.');
  const { analysis_id, ...revisions } = binding;
  await apiRequest(`/api/prescriptions/${encodeURIComponent(analysis_id)}/associations`, {
    method: 'POST',
    body: { ...revisions, medicine_ref: medicineRef(index), instruction_id: instructionId },
  });
}
