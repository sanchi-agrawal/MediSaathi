// Medicine information for one confirmed medicine
// (POST /api/prescriptions/{id}/medicines/explain, api/patient_explanations.py).
// The server only answers for a confirmed review, matches the medicine to a
// small reviewed fact registry, and returns identity_uncertain otherwise.
import { apiRequest } from './client';
import { ApiError } from './errors';
import type { MedicineSnapshot } from './prescriptions';

export interface MedicineInfo {
  status: 'explained' | 'identity_uncertain';
  record_index: number;
  medicine_name: string | null;
  ingredient: string | null;
  sections: { key: string; text: string }[];
  sources: string[];
  language: 'en' | 'hi';
  /** The prescription's own text, kept separate from general information. */
  prescription: { original_medicine_text: string | null; confirmed_linked_instruction: { raw_text: string | null } | null } | null;
}

export async function getMedicineInfo(snapshot: MedicineSnapshot, recordIndex: number, language: 'en' | 'hi' = 'en'): Promise<MedicineInfo> {
  const v = await apiRequest<Partial<MedicineInfo> & { analysis_id?: string; revision?: string }>(
    `/api/prescriptions/${encodeURIComponent(snapshot.analysis_id)}/medicines/explain`,
    { method: 'POST', body: { revision: snapshot.revision, record_index: recordIndex, language }, timeoutMs: 60_000 },
  );
  const valid =
    v &&
    v.analysis_id === snapshot.analysis_id &&
    v.record_index === recordIndex &&
    v.language === language &&
    (v.status === 'explained' || v.status === 'identity_uncertain') &&
    Array.isArray(v.sections) &&
    v.sections.every((s) => typeof s?.key === 'string' && typeof s?.text === 'string') &&
    Array.isArray(v.sources) &&
    v.sources.every((s) => typeof s === 'string' && s.startsWith('https://'));
  if (!valid) throw new ApiError('invalid_response', 'Invalid medicine information response.');
  return {
    status: v.status!,
    record_index: recordIndex,
    medicine_name: typeof v.medicine_name === 'string' ? v.medicine_name : null,
    ingredient: typeof v.ingredient === 'string' ? v.ingredient : null,
    sections: v.sections!,
    sources: v.sources!,
    language,
    prescription: v.prescription && typeof v.prescription === 'object' ? v.prescription : null,
  };
}
