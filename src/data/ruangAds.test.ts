import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BONUS_SHIPPING_PROFIT,
  FAQ_ITEMS,
  FOLLOWER_HIGHLIGHT,
  INCLUDED_FACILITIES,
  MENTOR_PROFILE,
  MODULES,
  PRICING,
  PROBLEMS,
  PROFILE_PORTFOLIO_ITEMS,
  TARGET_AUDIENCE_ITEMS,
  VALUE_STACK_ITEMS,
  VOUCHER,
  WA_TOPICS,
  WHATSAPP_CONSULTATION_HIGHLIGHT,
} from './ruangAds';

test('value stack estimated values sum accurately to Rp1.950.000 with Rp149.000 -> Rp99.000 via RAV50', () => {
  const sum = VALUE_STACK_ITEMS.reduce((acc, item) => acc + item.estimatedValue, 0);
  assert.equal(VALUE_STACK_ITEMS.length, 6);
  assert.equal(sum, 1950000);
  assert.equal(PRICING.estimatedValueTotal, 1950000);
  assert.equal(PRICING.estimatedValueTotalLabel, 'Rp1.950.000');
  assert.equal(PRICING.compareAtPrice, 0);
  assert.equal(PRICING.normalPrice, 149000);
  assert.equal(PRICING.promoPrice, 99000);
  assert.equal(PRICING.savings, 50000);
  assert.equal(PRICING.normalPrice - VOUCHER.discountAmount, PRICING.promoPrice);
  assert.equal(VOUCHER.code, 'RAV50');
  assert.equal(VOUCHER.durationMinutes, 15);
  assert.equal(VOUCHER.discountAmount, 50000);
  assert.equal(PRICING.normalPriceLabel, 'Rp149.000');
  assert.equal(PRICING.promoPriceLabel, 'Rp99.000');
  assert.equal(MODULES.length, 6);
  assert.equal(FAQ_ITEMS.length, 5);
});

test('copywriting enforces brand/persona rules (no Agan Collection, no praktisi Meta Ads, no saya/Anda)', () => {
  const blob = JSON.stringify({
    FOLLOWER_HIGHLIGHT,
    PROBLEMS,
    TARGET_AUDIENCE_ITEMS,
    MENTOR_PROFILE,
    MODULES,
    PROFILE_PORTFOLIO_ITEMS,
    INCLUDED_FACILITIES,
    BONUS_SHIPPING_PROFIT,
    WHATSAPP_CONSULTATION_HIGHLIGHT,
    VALUE_STACK_ITEMS,
    FAQ_ITEMS,
    WA_TOPICS,
  });

  assert.equal(/agan\s*collection/i.test(blob), false);
  assert.equal(/praktisi\s*meta\s*ads/i.test(blob), false);
  assert.equal(/bukan\s*profit/i.test(blob), false);
  assert.equal(/\bsaya\b/i.test(blob), false);
  assert.equal(/\banda\b/i.test(blob), false);
  assert.equal(MENTOR_PROFILE.role, 'Business Owner');
  assert.equal(MENTOR_PROFILE.highlight, '~9 Tahun Menjalankan Bisnis Fashion');
  assert.equal(MENTOR_PROFILE.pillars[2]?.value, 'Rp300–400 Juta');
  assert.equal(BONUS_SHIPPING_PROFIT.highlightAmount, 'Rp8–10 JUTA/BULAN');
  assert.equal(
    FOLLOWER_HIGHLIGHT.headline,
    'LO NGGAK HARUS PUNYA FOLLOWER BANYAK UNTUK MULAI BERIKLAN!',
  );
  assert.equal(
    WHATSAPP_CONSULTATION_HIGHLIGHT.headline,
    'SUDAH BELI RUANG ADS? LO BISA KONSULTASI LANGSUNG DENGAN GUE!',
  );
});
