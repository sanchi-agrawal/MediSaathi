// Medicine strip expiry (api/strip_routes.py). The server reads the strip,
// the user reviews and confirms, and the server decides the expiry status.
// The app never works out a date itself.
import { apiRequest } from './client';
import { ApiError } from './errors';

export type Association = 'same_product' | 'unclear';
export type ProductAssociation = 'single_product' | 'multiple_products' | 'unclear';
export type LabelKind = 'expiry' | 'manufacturing' | 'batch' | 'use_before' | 'unknown';

export interface DateObservation {
  raw_label: string | null;
  raw_date_text: string | null;
  raw_text: string | null;
  association: Association;
  confidence: number | null;
  uncertain: boolean;
  label_kind: LabelKind;
  parsed_date: { iso: string } | null;
  parse_issues: string[];
}

export interface StripPayload {
  medicine_name: string | null;
  batch_number: string | null;
  product_association: ProductAssociation;
  raw_expiry_text: string | null;
  expiry: { iso: string; precision: 'month' | 'day' } | null;
  needs_review: boolean;
  issues: string[];
  date_observations: DateObservation[];
}

export type ExpiryState = 'expired' | 'not_expired_by_date' | 'unclear';

export interface StripSnapshot {
  analysis_id: string;
  revision: string;
  status: 'not_requested' | 'running' | 'succeeded' | 'failed';
  payload: StripPayload | null;
  reviewed: boolean;
  confirmed: boolean;
  error: { category: string; message: string } | null;
  expiry_status?: { state: ExpiryState; as_of: string };
}

export interface StripEdits {
  medicine_name: string | null;
  batch_number: string | null;
  product_association: ProductAssociation;
  date_observations: Pick<DateObservation, 'raw_label' | 'raw_date_text' | 'raw_text' | 'association'>[];
}

const STATES = ['expired', 'not_expired_by_date', 'unclear'];

function parse(value: unknown): StripSnapshot {
  const s = value as Partial<StripSnapshot> & { scope?: string } | null;
  const payloadOk = (p: StripPayload | null | undefined) =>
    p === null ||
    (!!p &&
      Array.isArray(p.date_observations) &&
      Array.isArray(p.issues) &&
      ['single_product', 'multiple_products', 'unclear'].includes(p.product_association));
  if (
    !s ||
    s.scope !== 'strip' ||
    typeof s.analysis_id !== 'string' ||
    typeof s.revision !== 'string' ||
    !['not_requested', 'running', 'succeeded', 'failed'].includes(String(s.status)) ||
    typeof s.reviewed !== 'boolean' ||
    typeof s.confirmed !== 'boolean' ||
    !payloadOk(s.payload) ||
    (s.status === 'succeeded' && !s.payload) ||
    (s.expiry_status !== undefined && !STATES.includes(String(s.expiry_status?.state)))
  ) {
    throw new ApiError('invalid_response', 'Invalid strip response. No date was worked out.');
  }
  return s as StripSnapshot;
}

const path = (s: StripSnapshot) => `/api/strips/${encodeURIComponent(s.analysis_id)}`;

export async function uploadStrip(image: Uint8Array | Blob, mime: 'image/jpeg' | 'image/png', filename: string) {
  return parse(
    await apiRequest('/api/strips', {
      method: 'POST',
      body: image,
      headers: { 'Content-Type': mime, 'X-MediSaathi-Filename': encodeURIComponent(filename) },
      timeoutMs: 60_000,
    }),
  );
}

export async function analyzeStrip(s: StripSnapshot) {
  return parse(await apiRequest(`${path(s)}/analyze`, { method: 'POST', body: { revision: s.revision }, timeoutMs: 120_000 }));
}

export async function reviewStrip(s: StripSnapshot, edits: StripEdits) {
  return parse(await apiRequest(`${path(s)}/review`, { method: 'PUT', body: { revision: s.revision, ...edits } }));
}

export async function confirmStrip(s: StripSnapshot) {
  return parse(await apiRequest(`${path(s)}/confirm`, { method: 'POST', body: { revision: s.revision } }));
}
