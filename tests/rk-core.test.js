const test = require('node:test');
const assert = require('node:assert/strict');
const RK = require('../assets/js/rk-core.js');

test('normalizeDigits converts Arabic-Indic and Persian digits', () => {
  assert.equal(RK.normalizeDigits('٠٥٠'), '050');
  assert.equal(RK.normalizeDigits('۱۲'), '12');
  assert.equal(RK.normalizeDigits('abc 9'), 'abc 9');
});

test('isSaudiMobile accepts Arabic-Indic digits and spaces', () => {
  for (const ok of ['0506529642', '٠٥٠٦٥٢٩٦٤٢', '+966 50 652 9642', '00966506529642', '050-652-9642', '(050) 652 9642']) {
    assert.equal(RK.isSaudiMobile(ok), true, ok);
  }
  for (const bad of ['0112345678', '05065', 'abc', '', '+966 11 234 5678']) {
    assert.equal(RK.isSaudiMobile(bad), false, bad);
  }
});

test('isEmail', () => {
  assert.equal(RK.isEmail('info@rkfire.net'), true);
  assert.equal(RK.isEmail(' info@rkfire.net '), true);
  assert.equal(RK.isEmail('info@rkfire'), false);
  assert.equal(RK.isEmail('a b@c.com'), false);
});

test('validateFields returns first error per field', () => {
  const result = RK.validateFields([
    { name: 'name', value: '  ', rules: ['required'] },
    { name: 'phone', value: '123', rules: ['required', 'phone'] },
    { name: 'email', value: '', rules: ['email'] },
    { name: 'email2', value: 'x@', rules: ['email'] },
  ]);
  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, { name: 'required', phone: 'invalidPhone', email2: 'invalidEmail' });
  assert.deepEqual(RK.validateFields([{ name: 'p', value: '٠٥٠٦٥٢٩٦٤٢', rules: ['required', 'phone'] }]), { valid: true, errors: {} });
});

test('matchesFilters handles all, lists and no match', () => {
  const item = { city: 'riyadh', systems: 'sprinkler foam' };
  assert.equal(RK.matchesFilters(item, { city: 'all', systems: 'foam' }), true);
  assert.equal(RK.matchesFilters(item, { city: 'riyadh', systems: 'all' }), true);
  assert.equal(RK.matchesFilters(item, { city: 'jeddah', systems: 'all' }), false);
  assert.equal(RK.matchesFilters(item, { city: 'riyadh', systems: 'hydrant' }), false);
  assert.equal(RK.matchesFilters(item, {}), true);
});

test('resolveProductParam rejects unknown and malicious slugs', () => {
  const allowed = ['rkfire-edj'];
  assert.equal(RK.resolveProductParam('?product=rkfire-edj', allowed), 'rkfire-edj');
  assert.equal(RK.resolveProductParam('?a=1&product=rkfire-edj#x', allowed), 'rkfire-edj');
  assert.equal(RK.resolveProductParam('?product=%3Cimg%20onerror%3Dx%3E', allowed), null);
  assert.equal(RK.resolveProductParam('?product=unknown', allowed), null);
  assert.equal(RK.resolveProductParam('', allowed), null);
  assert.equal(RK.resolveProductParam('?product=%E0%A4%A', allowed), null);
});

test('t returns localized text and falls back to key', () => {
  assert.equal(RK.t('ar', 'required'), 'هذا الحقل مطلوب');
  assert.equal(RK.t('en', 'required'), 'This field is required');
  assert.equal(RK.t('ar', 'nope'), 'nope');
  assert.equal(RK.t('fr', 'required'), 'This field is required');
});

test('isSaudiMobile ignores bidi control marks from pasted numbers', () => {
  assert.equal(RK.isSaudiMobile('‭+966 50 652 9642‬'), true);
  assert.equal(RK.isSaudiMobile('‎0506529642'), true);
  assert.equal(RK.isSaudiMobile('⁦٠٥٠٦٥٢٩٦٤٢⁩'), true);
  assert.equal(RK.isSaudiMobile('؜05‏06529642'), true);
});

test('wizardSubmitAction advances instead of submitting before the last step', () => {
  assert.equal(RK.wizardSubmitAction(0, 3, true), 'next');
  assert.equal(RK.wizardSubmitAction(1, 3, true), 'next');
  assert.equal(RK.wizardSubmitAction(1, 3, false), 'stay');
  assert.equal(RK.wizardSubmitAction(2, 3, false), 'stay');
  assert.equal(RK.wizardSubmitAction(2, 3, true), 'submit');
});

test('PRODUCTS lists the eight product slugs', () => {
  assert.deepEqual(RK.PRODUCTS, ['rkfire-edj', 'rkfire-dj', 'rkfire-ej', 'ebitt-end-suction', 'ebitt-split-case', 'ulfm-end-suction', 'ulfm-split-case', 'ulfm-vertical-turbine']);
});
