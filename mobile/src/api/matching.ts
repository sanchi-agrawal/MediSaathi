// Medicine catalogue candidates (api/team_routes.py), validated like the
// website's lib/team.ts parseMatches(). Candidates are never verified
// identities and never substitution advice.
import { apiRequest } from './client';
import { ApiError } from './errors';
import type { MedicineSnapshot } from './prescriptions';

export interface Candidate {
  candidate_id: string;
  name: string;
  salt: string | null;
  strength: string | null;
  form: string | null;
  score: number;
  review_reasons: string[];
  identity_verified: false;
}
export interface MatchRecord {
  medicine_ref: string;
  name: string | null;
  state: 'review_required' | 'unmatched';
  candidates: Candidate[];
  selected: string | null;
  message: string;
}
export interface Matches {
  analysis_id: string;
  revision: string;
  state: 'not_requested' | 'ready';
  records: MatchRecord[];
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string');
const invalid = (): never => {
  throw new ApiError('invalid_response', 'The integration response could not be validated. No result is displayed.');
};

export function parseMatches(v: unknown): Matches {
  if (!object(v) || typeof v.analysis_id !== 'string' || typeof v.revision !== 'string' || !['ready', 'not_requested'].includes(String(v.state)) || !Array.isArray(v.records)) return invalid();
  for (const r of v.records) {
    if (!object(r) || typeof r.medicine_ref !== 'string' || !(r.name === null || typeof r.name === 'string') || !['unmatched', 'review_required'].includes(String(r.state)) || typeof r.message !== 'string' || !Array.isArray(r.candidates)) return invalid();
    for (const c of r.candidates) {
      if (
        !object(c) ||
        typeof c.candidate_id !== 'string' ||
        !c.candidate_id.startsWith('person2:catalogue:') ||
        typeof c.name !== 'string' ||
        !['salt', 'strength', 'form'].every((k) => c[k] === null || typeof c[k] === 'string') ||
        typeof c.score !== 'number' ||
        !Number.isFinite(c.score) ||
        c.score < 0 ||
        c.score > 100 ||
        !strings(c.review_reasons) ||
        c.identity_verified !== false
      )
        return invalid();
    }
    if (r.selected !== null && !(r.candidates as Candidate[]).some((c) => c.candidate_id === r.selected)) return invalid();
  }
  return v as unknown as Matches;
}

function forSource(v: unknown, s: MedicineSnapshot) {
  const m = parseMatches(v);
  if (m.analysis_id !== s.analysis_id || m.revision !== s.revision) throw new ApiError('stale_result', 'Medicine revision changed. Reload current records.');
  return m;
}
const path = (s: MedicineSnapshot) => `/api/prescriptions/${encodeURIComponent(s.analysis_id)}/matching`;

export const matchingApi = {
  current: async (s: MedicineSnapshot) => forSource(await apiRequest('/api/matching/current'), s),
  match: async (s: MedicineSnapshot) => forSource(await apiRequest(path(s), { method: 'POST', body: { revision: s.revision } }), s),
  select: async (s: MedicineSnapshot, medicine_ref: string, candidate_id: string) =>
    forSource(await apiRequest(`${path(s)}/selection`, { method: 'POST', body: { revision: s.revision, medicine_ref, candidate_id } }), s),
};
