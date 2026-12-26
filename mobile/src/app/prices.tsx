// The website's Medicine Price Comparison page (MarketPricing.tsx): provisional
// notice, catalogue search, product facts, Platform / Location / Recorded
// availability filters and listing cards with the website's labels.
// Deliberate difference: the website's "Sort listed prices" (low to high /
// high to low) is left out, so nothing is ranked; listings stay in the
// server's order (comparisons_enabled: false). "View Listing" opens only on
// approved pharmacy sites.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { userMessage } from '@/api/errors';
import { getListings, searchListings, type ListedMedicine, type ListingResult } from '@/api/pricing';
import { ChipGroup, TextField } from '@/components/form';
import { NeedsServer } from '@/components/ServerStatusCard';
import { AppText, Badge, Button, LoadingRow, Notice, PageHeading, Panel, Screen } from '@/components/ui';
import { translate, useLanguage } from '@/i18n';
import { httpsHost, isPharmacyListingUrl } from '@/lib/links';
import { useTheme } from '@/theme';

const normalized = (s: string) => s.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

function Content() {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const params = useLocalSearchParams<{ q?: string }>();
  const [items, setItems] = useState<ListedMedicine[]>([]);
  const [query, setQuery] = useState(params.q ?? '');
  const [selected, setSelected] = useState<ListedMedicine | null>(null);
  const [result, setResult] = useState<ListingResult | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [platform, setPlatform] = useState('');
  const [city, setCity] = useState('');
  const [availability, setAvailability] = useState('');
  const [reload, setReload] = useState(0);
  const epoch = useRef(0);

  useEffect(() => {
    let active = true;
    searchListings('').then(
      (v) => {
        if (!active) return;
        setItems(v);
        setBusy(false);
      },
      (e) => {
        if (!active) return;
        setError(translate(userMessage(e)));
        setBusy(false);
      },
    );
    return () => {
      active = false;
    };
  }, [reload]);

  const matches = useMemo(
    () => items.filter((m) => normalized(query).every((word) => normalized([m.name, m.composition, m.strength, m.form].join(' ')).some((token) => token.startsWith(word)))),
    [items, query],
  );

  async function choose(m: ListedMedicine) {
    const n = ++epoch.current;
    setSelected(m);
    setQuery(m.name);
    setResult(null);
    setError('');
    setBusy(true);
    setPlatform('');
    setCity('');
    setAvailability('');
    try {
      const r = await getListings(m.item_id);
      if (n === epoch.current) setResult(r);
    } catch (e) {
      if (n === epoch.current) setError(translate(userMessage(e)));
    } finally {
      if (n === epoch.current) setBusy(false);
    }
  }

  const listings = (result?.listings ?? []).filter(
    (o) => (!platform || o.platform_name === platform) && (!city || o.city === city) && (!availability || o.availability === availability),
  );
  const money = (value: string | null) =>
    value === null ? t('Not recorded') : new Intl.NumberFormat(language === 'hi' ? 'hi-IN' : 'en-IN', { style: 'currency', currency: 'INR' }).format(Number(value));
  const all = { value: '', label: 'All' };

  return (
    <Screen>
      <PageHeading eyebrow="Provisional listed prices" title="Medicine Price Comparison" description="Compare available medicine listings across healthcare platforms." />
      <Notice title="Provisional listed prices">
        These are workbook-listed observations, not verified live offers. Collection date, pack quantity and delivery pincode are unknown. Listings are not equivalent offers; no cheapest offer, savings or unit price is calculated.
      </Notice>

      <Panel>
        <TextField
          label="Search medicines"
          value={query}
          placeholder={t('Search brand, ingredient, strength or form')}
          autoCapitalize="none"
          onChangeText={(v) => {
            epoch.current++;
            setQuery(v);
            setSelected(null);
            setResult(null);
            setError('');
          }}
        />
        {!selected && items.length > 0 && (
          <View style={{ gap: 8 }} accessibilityLabel={t('Select the exact product')}>
            {matches.map((m) => (
              <Pressable
                key={m.item_id}
                onPress={() => void choose(m)}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  minHeight: 48,
                  padding: 12,
                  borderRadius: 9,
                  borderWidth: 1,
                  borderColor: colors.secondaryBorder,
                  backgroundColor: pressed ? colors.activeBg : 'transparent',
                  gap: 2,
                })}>
                {/* Product names are source data: shown as recorded. */}
                <AppText variant="label" color={colors.secondaryText}>{`${m.name} · ${m.strength || t('Not recorded')} · ${m.form || t('Not recorded')}`}</AppText>
                <AppText variant="caption" muted>{`${m.composition ?? ''} · ${m.manufacturer ?? ''}`}</AppText>
              </Pressable>
            ))}
            {!matches.length && (
              <AppText variant="caption" muted accessibilityLiveRegion="polite">
                {t('Medicine not found in our current pricing catalogue.')}
              </AppText>
            )}
          </View>
        )}
        {busy && <LoadingRow text="Loading medicine listings…" />}
        {error ? (
          <View style={{ gap: 8 }}>
            <Notice tone="danger">{error}</Notice>
            <Button variant="secondary" title={selected ? 'Retry listings' : 'Retry catalogue'} onPress={() => (selected ? void choose(selected) : setReload((n) => n + 1))} />
          </View>
        ) : null}
      </Panel>

      {selected && (
        <Panel>
          <AppText variant="heading">{selected.name}</AppText>
          {(
            [
              ['Composition', selected.composition],
              ['Strength', selected.strength],
              ['Dosage form', selected.form],
              ['Manufacturer', selected.manufacturer],
            ] as const
          ).map(([label, value]) => (
            <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <AppText variant="caption" muted>
                {t(label)}
              </AppText>
              <AppText variant="caption" style={{ flex: 1, textAlign: 'right' }}>
                {value || t('Not recorded')}
              </AppText>
            </View>
          ))}
          <AppText variant="caption" muted>
            {t('Selecting a product does not substitute your prescribed medicine.')}
          </AppText>
        </Panel>
      )}

      {result && (
        <>
          <Panel>
            <ChipGroup label="Platform" translateOptions={false} options={[{ value: '', label: t('All') }, ...[...new Set(result.listings.map((o) => o.platform_name))].map((v) => ({ value: v, label: v }))]} value={platform} onChange={setPlatform} />
            <ChipGroup label="Location" options={[all, ...[...new Set(result.listings.map((o) => o.city))].map((v) => ({ value: v, label: v }))]} value={city} onChange={setCity} />
            <ChipGroup
              label="Recorded availability"
              options={[all, { value: 'in_stock', label: 'In stock (recorded)' }, { value: 'out_of_stock', label: 'Out of stock (recorded)' }]}
              value={availability}
              onChange={setAvailability}
            />
          </Panel>
          {listings.map((o) => (
            <Panel key={o.observation_id}>
              <AppText variant="heading">{o.platform_name}</AppText>
              <Badge tone="muted">Provisional · not independently verified</Badge>
              <AppText variant="subheading">{o.listed_name}</AppText>
              {(
                [
                  ['MRP', money(o.mrp_inr)],
                  ['Dataset selling price', money(o.selling_price_inr)],
                  ['Location', t(o.city)],
                  ['Recorded availability', t(o.availability === 'in_stock' ? 'In stock (recorded)' : 'Out of stock (recorded)')],
                ] as const
              ).map(([label, value]) => (
                <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <AppText variant="caption" muted>
                    {t(label)}
                  </AppText>
                  <AppText variant="caption">{value}</AppText>
                </View>
              ))}
              {o.warnings.includes('selling_exceeds_mrp') && <Notice tone="warning">Price exceeds recorded MRP; source review required.</Notice>}
              {isPharmacyListingUrl(o.url) ? (
                <Button
                  variant="secondary"
                  icon="open-outline"
                  title="View Listing"
                  accessibilityHint={translate('Opens {0}. The price there may be different.', [httpsHost(o.url) ?? ''])}
                  onPress={() => void Linking.openURL(o.url)}
                />
              ) : (
                <AppText variant="caption" muted>
                  {t('Link not shown: not an approved pharmacy website.')}
                </AppText>
              )}
            </Panel>
          ))}
          {!listings.length && (
            <AppText variant="caption" muted>
              {t(result.state === 'no_match' ? 'Medicine not found in our current pricing catalogue.' : 'No listings match these filters.')}
            </AppText>
          )}
        </>
      )}
      {!selected && !busy && (
        <AppText variant="caption" muted>
          {t('Choose a catalogue product to view its listings.')}
        </AppText>
      )}
    </Screen>
  );
}

export default function Prices() {
  return (
    <NeedsServer title="Medicine Price Comparison">
      <Content />
    </NeedsServer>
  );
}
