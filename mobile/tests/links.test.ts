// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { httpsHost, isPharmacyListingUrl } from '../src/lib/links';

test('only https links on the allowed pharmacy hosts are opened', () => {
  assert.ok(isPharmacyListingUrl('https://www.1mg.com/drugs/dolo-650-tablet-74467'));
  assert.ok(isPharmacyListingUrl('https://pharmeasy.in/online-medicine-order/x'));
  assert.ok(isPharmacyListingUrl('https://www.apollopharmacy.in/otc/x?y=1'));
  assert.ok(isPharmacyListingUrl('https://apollo247.com:443/x'));
  for (const bad of [
    'http://www.1mg.com/x',
    'https://www.1mg.com.evil.com/x',
    'https://evil.com/www.1mg.com',
    'https://user@www.1mg.com/x',
    'https://www.1mg.com:8443/x',
    'javascript:alert(1)',
    'https://evil.com#https://www.1mg.com',
    '',
  ]) {
    assert.equal(isPharmacyListingUrl(bad), false, bad);
  }
});

test('httpsHost reads the host of plain https URLs only', () => {
  assert.equal(httpsHost('https://WWW.NHS.UK/medicines/'), 'www.nhs.uk');
  assert.equal(httpsHost('https://medlineplus.gov'), 'medlineplus.gov');
  assert.equal(httpsHost('ftp://x.com'), null);
});
