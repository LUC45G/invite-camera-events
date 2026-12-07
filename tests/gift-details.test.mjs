import assert from 'node:assert/strict';
import test from 'node:test';
import { state } from './helpers/setup-environment.mjs';
const { weddingEvent } = await import('../lib/event-data.ts');
const getAnswer = () => weddingEvent.faq.find(item => item.question === 'Regalos').answer;

test.beforeEach(() => {
  for (const key of ['GIFT_ALIAS', 'GIFT_CVU', 'GIFT_HOLDER']) delete state.installation[key];
});

test('gift details come from server configuration and preserve leading zeros and separate lines', () => {
  Object.assign(state.installation, { GIFT_ALIAS: 'alias-de-prueba', GIFT_CVU: '0000000000000000000001', GIFT_HOLDER: 'Titular de prueba' });
  assert.ok(getAnswer().endsWith('\n\nAlias: alias-de-prueba\nCVU: 0000000000000000000001\nNombre: Titular de prueba'));
});

test('missing or empty gift fields produce no empty labels or extra blank paragraphs', () => {
  const withoutDetails = getAnswer();
  assert.ok(withoutDetails.includes('Queremos que compartas'));
  assert.ok(!withoutDetails.includes('Alias:'));
  assert.ok(!withoutDetails.endsWith('\n'));
  Object.assign(state.installation, { GIFT_ALIAS: '', GIFT_CVU: '', GIFT_HOLDER: '' });
  assert.equal(getAnswer(), withoutDetails);
  state.installation.GIFT_ALIAS = 'alias-de-prueba';
  assert.ok(getAnswer().endsWith('\n\nAlias: alias-de-prueba'));
  assert.ok(!getAnswer().includes('CVU:'));
  assert.ok(!getAnswer().includes('Nombre:'));
});
