// Provisional, historical pharmacy listings. Shown in the server's order with
// no ranking, no "cheapest" and no comparison (the server sends
// comparisons_enabled: false). Links open only on approved pharmacy sites.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';

import { userMessage } from '@/api/errors';
import { getListings, searchListings, type ListedMedicine, type ListingResult } from '@/api/pricing';
import { TextField } from '@/components/form';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Button, Card, EmptyState, Notice, Screen } from '@/components/ui';
import { httpsHost, isPharmacyListingUrl } from '@/lib/links';
import { useAuth } from '@/state/auth';
import { spacing, useTheme } from '@/theme';

const WARNING_TEXT: Record<string, string> = {
  collection_date_missing: 'Date recorded: unknown',
  pack_quantity_unknown: 'Pack size: unknown',
  source_not_independently_verified: 'Not independently verified',
  delivery_pincode_unknown: 'Delivery area: unknown',
  selling_exceeds_mrp: 'Listed price is above MRP (possible data error)',
  excel_numeric_precision_normalized: 'Price rounded to the nearest paisa',
};

const rupees = (value: string | null) => (value === null ? 'not recorded' : `₹${value}`);
const describe = (m: ListedMedicine) => [m.strength, m.form, m.composition].filter(Boolean).join(' · ');

function Loading({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <AppText muted>{text}</AppText>
    </View>
  );
}

function Listings({ item, onBack }: { item: ListedMedicine; onBack: () => void }) {
  const { colors } = useTheme();
  const [result, setResult] = useState<ListingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getListings(item.item_id).then(
      (r) => !cancelled && setResult(r),
      (e) => !cancelled && setError(userMessage(e)),
    );
    return () => {
      cancelled = true;
    };
  }, [item.item_id, attempt]);

  return (
    <>
      <Button title="Back to medicines" icon="arrow-back" variant="ghost" onPress={onBack} />
      <View style={{ gap: 2 }}>
        <AppText variant="heading">{item.name}</AppText>
        {describe(item) !== '' && <AppText muted>{describe(item)}</AppText>}
        {item.manufacturer && <AppText variant="caption" muted>{item.manufacturer}</AppText>}
      </View>

      {error ? (
        <Notice tone="danger">
          <AppText variant="caption">{error}</AppText>
          <Button
            title="Try again"
            variant="ghost"
            onPress={() => {
              setError(null);
              setAttempt((n) => n + 1);
            }}
          />
        </Notice>
      ) : !result ? (
        <Loading text="Loading listings…" />
      ) : result.listings.length === 0 ? (
        <EmptyState icon="pricetag" title="No listings recorded" message="There are no recorded pharmacy listings for this medicine." />
      ) : (
        result.listings.map((l) => (
          <Card key={l.observation_id}>
            <AppText variant="subheading">{l.platform_name}</AppText>
            <AppText>{l.listed_name}</AppText>
            <AppText>{`MRP ${rupees(l.mrp_inr)} · Listed price ${rupees(l.selling_price_inr)}`}</AppText>
            <AppText variant="caption" muted>
              {`${l.city} · ${l.availability === 'in_stock' ? 'In stock when recorded' : 'Out of stock when recorded'}`}
            </AppText>
            {l.warnings.map((w) => (
              <AppText key={w} variant="caption" color={w === 'selling_exceeds_mrp' ? colors.warning : colors.textMuted}>
                {`• ${WARNING_TEXT[w] ?? w.replace(/_/g, ' ')}`}
              </AppText>
            ))}
            {isPharmacyListingUrl(l.url) ? (
              <Button
                title={`Open on ${httpsHost(l.url)}`}
                icon="open-outline"
                variant="ghost"
                accessibilityHint="Opens the pharmacy website. The price there may be different."
                onPress={() => void Linking.openURL(l.url)}
              />
            ) : (
              <AppText variant="caption" muted>Link not shown: not an approved pharmacy website.</AppText>
            )}
          </Card>
        ))
      )}
    </>
  );
}

function PricesContent() {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<ListedMedicine[] | null>(null);
  const [searching, setSearching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ListedMedicine | null>(null);
  // Each search gets a new id so repeating the same search still reloads.
  const [request, setRequest] = useState({ q: '', id: 0 });

  useEffect(() => {
    let cancelled = false;
    searchListings(request.q).then(
      (r) => {
        if (cancelled) return;
        setItems(r);
        setSearching(false);
      },
      (e) => {
        if (cancelled) return;
        setError(userMessage(e));
        setSearching(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [request]);

  function search() {
    setError(null);
    setSearching(true);
    setRequest((prev) => ({ q: query, id: prev.id + 1 }));
  }

  if (selected) return <Listings item={selected} onBack={() => setSelected(null)} />;

  return (
    <>
      <TextField
        label="Search medicines"
        value={query}
        onChangeText={setQuery}
        placeholder="e.g. Dolo or paracetamol"
        returnKeyType="search"
        onSubmitEditing={search}
        autoCapitalize="none"
      />
      <Button title="Search" icon="search" variant="secondary" loading={searching} onPress={search} />
      {error && <Notice tone="danger">{error}</Notice>}
      {searching && !items ? (
        <Loading text="Loading medicines…" />
      ) : items && items.length === 0 ? (
        <EmptyState icon="search" title="No medicines found" message="Try a shorter name or the ingredient, like paracetamol." />
      ) : (
        items?.map((m) => (
          <Card key={m.item_id} onPress={() => setSelected(m)} accessibilityLabel={`${m.name}, see listings`}>
            <AppText variant="subheading">{m.name}</AppText>
            {describe(m) !== '' && <AppText variant="caption" muted>{describe(m)}</AppText>}
          </Card>
        ))
      )}
    </>
  );
}

export default function Prices() {
  const { session } = useAuth();
  return (
    <Screen>
      <Notice tone="warning" title="Provisional, historical listings, not live prices">
        These prices were recorded earlier from pharmacy websites. They are not independently verified and may have changed. MediSaathi does not compare or rank them.
      </Notice>
      {session === 'active' ? <PricesContent /> : <NeedsServer>{null}</NeedsServer>}
    </Screen>
  );
}
