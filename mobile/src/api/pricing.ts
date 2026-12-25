// Provisional, historical medicine listings (api/market_routes.py). The server
// sets comparisons_enabled: false, so the app shows listings as-is: no
// "cheapest", no ranking, no price comparison.
import { apiRequest } from './client';
import { ApiError } from './errors';

export interface ListedMedicine {
  item_id: string;
  name: string;
  composition: string | null;
  strength: string | null;
  form: string | null;
  manufacturer: string | null;
}

export interface Listing {
  observation_id: string;
  platform_name: string;
  listed_name: string;
  mrp_inr: string | null;
  selling_price_inr: string | null;
  availability: 'in_stock' | 'out_of_stock';
  city: string;
  url: string;
  warnings: string[];
}

export interface ListingResult {
  state: 'listed' | 'no_match';
  item: ListedMedicine | null;
  listings: Listing[];
}

const PRICE = /^\d+\.\d{2}$/;

export async function searchListings(query: string): Promise<ListedMedicine[]> {
  const v = await apiRequest<{ schema_version?: string; items?: ListedMedicine[]; comparisons_enabled?: unknown }>(
    `/api/pricing/listings/catalogue?q=${encodeURIComponent(query.trim())}`,
  );
  if (
    v?.schema_version !== 'market-listed-v1' ||
    v.comparisons_enabled !== false ||
    !Array.isArray(v.items) ||
    !v.items.every((m) => typeof m?.item_id === 'string' && typeof m?.name === 'string')
  ) {
    throw new ApiError('invalid_response', 'Invalid medicine listing response.');
  }
  return v.items;
}

export async function getListings(itemId: string): Promise<ListingResult> {
  const v = await apiRequest<{
    schema_version?: string;
    state?: string;
    item?: ListedMedicine | null;
    observations?: (Listing & { item_id?: string; verification_status?: string; historical?: boolean })[];
    comparisons_enabled?: unknown;
    provisional?: unknown;
  }>('/api/pricing/listings/lookup', { method: 'POST', body: { item_id: itemId } });
  const ok =
    v?.schema_version === 'market-listed-v1' &&
    (v.state === 'listed' || v.state === 'no_match') &&
    v.comparisons_enabled === false &&
    v.provisional === true &&
    Array.isArray(v.observations) &&
    v.observations.every(
      (o) =>
        o.item_id === itemId &&
        o.verification_status === 'provisional' &&
        o.historical === true &&
        Array.isArray(o.warnings) &&
        [o.mrp_inr, o.selling_price_inr].every((p) => p === null || (typeof p === 'string' && PRICE.test(p))),
    );
  if (!ok) throw new ApiError('invalid_response', 'Invalid medicine listing response.');
  return { state: v.state as ListingResult['state'], item: v.item ?? null, listings: v.observations! };
}
