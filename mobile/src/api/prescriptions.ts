// Prescription endpoints (api/main.py and api/section_routes.py).
// Types mirror frontend/src/lib/api.ts, prescriptions.ts and sections.ts.
import { apiRequest } from './client';
import { ApiError } from './errors';

export type Status = 'not_requested' | 'running' | 'succeeded' | 'failed';
export type MedicineForm = 'tablet' | 'capsule' | 'syrup' | 'drops';

export interface MedicineRecord {
  raw_text: string | null;
  name: string | null;
  salt: string | null;
  strength: string | null;
  form: MedicineForm | null;
  frequency_pattern: string | null;
  duration_days: number | null;
  timing: string | null;
  confidence: number | null;
  needs_review: boolean;
}

export interface ReviewRequirement {
  record_index: number;
  flagged: boolean;
  missing_fields: string[];
  unsupported_fields: string[];
  confidence_state: 'unknown' | 'low' | 'acceptable';
  can_resolve: boolean;
}

export interface MedicineSnapshot {
  analysis_id: string;
  revision: string;
  status: Status;
  original_records: MedicineRecord[] | null;
  records: MedicineRecord[] | null;
  error: { category: string; message: string } | null;
  reviewed: boolean;
  confirmed: boolean;
  review_requirements?: ReviewRequirement[];
}

export interface InstructionRecord {
  instruction_id: string;
  medicine_name_raw: string | null;
  raw_text: string | null;
  dose_quantity_raw: string | null;
  dose_unit_raw: string | null;
  frequency_raw: string | null;
  route_raw: string | null;
  timing_raw: string | null;
  duration_raw: string | null;
  uncertainty_reasons: string[];
  needs_review: boolean;
  confirmation_required: true;
}

export interface InstructionEnvelope {
  schema_version: 'medication-instructions-v1';
  source_image_sha256: string;
  instructions: InstructionRecord[];
  issues: string[];
  confirmation_required: true;
}

export interface InstructionSnapshot {
  analysis_id: string;
  scope: 'instructions';
  revision: string;
  status: Status;
  original_payload: InstructionEnvelope | null;
  payload: InstructionEnvelope | null;
  error: { category: string; message: string } | null;
  reviewed: boolean;
  confirmed: boolean;
}

const FIELDS = ['raw_text', 'name', 'salt', 'strength', 'form', 'frequency_pattern', 'duration_days', 'timing', 'confidence', 'needs_review'] as const;
const TEXT_FIELDS = ['raw_text', 'name', 'salt', 'strength', 'frequency_pattern', 'timing'] as const;
const FORMS: (MedicineForm | null)[] = ['tablet', 'capsule', 'syrup', 'drops', null];

/** Exact 10-field record check, as the backend expects on review. */
export function isMedicine(value: unknown): value is MedicineRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const r = value as Record<string, unknown>;
  if (Object.keys(r).length !== FIELDS.length || !FIELDS.every((f) => Object.hasOwn(r, f))) return false;
  if (!TEXT_FIELDS.every((f) => r[f] === null || (typeof r[f] === 'string' && (r[f] as string).trim().length > 0))) return false;
  const days = r.duration_days;
  const conf = r.confidence;
  return (
    FORMS.includes(r.form as MedicineForm | null) &&
    (days === null || (typeof days === 'number' && Number.isInteger(days) && days > 0)) &&
    (conf === null || (typeof conf === 'number' && conf >= 0 && conf <= 1)) &&
    typeof r.needs_review === 'boolean'
  );
}

function parseMedicines(value: unknown): MedicineSnapshot {
  const v = value as MedicineSnapshot | null;
  const recordsOk = (list: unknown) => list === null || (Array.isArray(list) && list.every(isMedicine));
  if (
    !v ||
    typeof v.analysis_id !== 'string' ||
    typeof v.revision !== 'string' ||
    !['not_requested', 'running', 'succeeded', 'failed'].includes(v.status) ||
    typeof v.reviewed !== 'boolean' ||
    typeof v.confirmed !== 'boolean' ||
    !recordsOk(v.records) ||
    !recordsOk(v.original_records)
  ) {
    throw new ApiError('invalid_response', 'The server returned an invalid prescription.');
  }
  return v;
}

function parseInstructions(value: unknown, analysisId: string): InstructionSnapshot {
  const v = value as InstructionSnapshot | null;
  if (!v || v.analysis_id !== analysisId || v.scope !== 'instructions' || typeof v.revision !== 'string' || typeof v.reviewed !== 'boolean') {
    throw new ApiError('invalid_response', 'The server returned invalid directions.');
  }
  return v;
}

const rx = (id: string) => `/api/prescriptions/${encodeURIComponent(id)}`;
const EXTRACTION_TIMEOUT = 120_000; // Gemini reading can take a while

export async function uploadPrescription(image: Uint8Array | Blob, mime: 'image/jpeg' | 'image/png', filename: string) {
  return parseMedicines(
    await apiRequest('/api/prescriptions', {
      method: 'POST',
      body: image,
      headers: { 'Content-Type': mime, 'X-MediSaathi-Filename': encodeURIComponent(filename) },
      timeoutMs: 60_000,
    }),
  );
}

/** The prescription the server holds for this account, or null if none (expired or never uploaded). */
export async function getCurrentPrescription(): Promise<MedicineSnapshot | null> {
  try {
    return parseMedicines(await apiRequest('/api/prescriptions/current'));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function analyzeMedicines(s: MedicineSnapshot) {
  return parseMedicines(await apiRequest(`${rx(s.analysis_id)}/analyze`, { method: 'POST', body: { revision: s.revision }, timeoutMs: EXTRACTION_TIMEOUT }));
}

export async function saveMedicineReview(s: MedicineSnapshot, records: MedicineRecord[]) {
  if (!records.every(isMedicine)) throw new ApiError('invalid_input', 'Some medicine fields are not valid.');
  return parseMedicines(await apiRequest(`${rx(s.analysis_id)}/review`, { method: 'PUT', body: { revision: s.revision, records } }));
}

export async function confirmMedicines(s: MedicineSnapshot) {
  return parseMedicines(await apiRequest(`${rx(s.analysis_id)}/confirm`, { method: 'POST', body: { revision: s.revision } }));
}

const ins = (id: string) => `${rx(id)}/sections/instructions`;

export async function getInstructions(analysisId: string) {
  return parseInstructions(await apiRequest(ins(analysisId)), analysisId);
}

export async function analyzeInstructions(s: InstructionSnapshot) {
  return parseInstructions(
    await apiRequest(`${ins(s.analysis_id)}/analyze`, { method: 'POST', body: { revision: s.revision }, timeoutMs: EXTRACTION_TIMEOUT }),
    s.analysis_id,
  );
}

export async function saveInstructionsReview(s: InstructionSnapshot, payload: InstructionEnvelope) {
  return parseInstructions(await apiRequest(`${ins(s.analysis_id)}/review`, { method: 'PUT', body: { revision: s.revision, payload } }), s.analysis_id);
}

export async function confirmInstructions(s: InstructionSnapshot) {
  return parseInstructions(await apiRequest(`${ins(s.analysis_id)}/confirm`, { method: 'POST', body: { revision: s.revision } }), s.analysis_id);
}

// Whole-prescription explanation (POST /api/prescriptions/{id}/explanation),
// validated like the website's parseExplanation(). Only confirmed text is
// explained; names, numbers and units are kept as written.
export type ExplanationLanguage = 'en' | 'hi' | 'hinglish';
export interface ExplanationPayload {
  schema_version: 'prescription-explanation-v1';
  status: 'empty' | 'explained';
  language: ExplanationLanguage;
  medicines: { record_index: number; fields: { field: string; text: string }[]; glossary: { text: string } | null }[];
  issues: { text: string }[];
  notice: string;
  summary?: {
    title: string;
    notice: string;
    sections: Record<
      string,
      { title: string; confirmed: boolean; issues: string[]; records: { record_id: string; original_text: string | null; fields: { field: string; text: string }[]; uncertainty_reasons: string[]; needs_review: boolean }[] }
    >;
  };
}

export async function explainPrescription(data: MedicineSnapshot, language: ExplanationLanguage): Promise<ExplanationPayload> {
  const result = await apiRequest<{ revision?: string; analysis_id?: string; payload?: unknown; summary?: unknown }>(
    `/api/prescriptions/${encodeURIComponent(data.analysis_id)}/explanation`,
    { method: 'POST', body: { revision: data.revision, language }, timeoutMs: 90_000 },
  );
  if (result.revision !== data.revision || result.analysis_id !== data.analysis_id) throw new ApiError('stale_result', 'The explanation is no longer current.');
  const p = result.payload as ExplanationPayload | undefined;
  const valid =
    !!p &&
    p.schema_version === 'prescription-explanation-v1' &&
    ['empty', 'explained'].includes(p.status) &&
    p.language === language &&
    typeof p.notice === 'string' &&
    Array.isArray(p.medicines) &&
    Array.isArray(p.issues) &&
    p.medicines.every(
      (m) =>
        typeof m.record_index === 'number' &&
        Array.isArray(m.fields) &&
        m.fields.every((f) => typeof f.text === 'string' && typeof f.field === 'string') &&
        (m.glossary === null || typeof m.glossary?.text === 'string'),
    ) &&
    p.issues.every((i) => typeof i.text === 'string');
  if (!valid) throw new ApiError('invalid_response', 'The explanation response is invalid.');
  const s = result.summary as ExplanationPayload['summary'] & { language?: string };
  const summaryOk =
    !!s &&
    s.language === language &&
    typeof s.title === 'string' &&
    typeof s.notice === 'string' &&
    !!s.sections?.instructions &&
    typeof s.sections.instructions.title === 'string' &&
    Array.isArray(s.sections.instructions.records) &&
    s.sections.instructions.records.every((r) => typeof r.record_id === 'string' && Array.isArray(r.fields) && Array.isArray(r.uncertainty_reasons));
  return { ...p!, ...(summaryOk ? { summary: s } : {}) };
}
