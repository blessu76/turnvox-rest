const { test } = require('node:test');
const assert = require('node:assert/strict');
const core = require('../assets/translate.core.js');

const OPTIONS = ['ko', 'en', 'ja', 'zh', 'de'];

test('Korean as source disables the Korean target, keeps the non-Korean targets', () => {
  assert.equal(core.isDisabledTarget('ko', 'ko'), true);
  for (const value of ['en', 'ja', 'zh', 'de']) {
    assert.equal(core.isDisabledTarget('ko', value), false);
  }
});

test('Non-Korean source disables every non-Korean target, keeps Korean', () => {
  for (const source of ['en', 'ja', 'zh', 'de']) {
    assert.equal(core.isDisabledTarget(source, 'ko'), false);
    for (const value of ['en', 'ja', 'zh', 'de']) {
      assert.equal(core.isDisabledTarget(source, value), true, `${source}->${value}`);
    }
  }
});

test('resolveTargets marks disabled options and keeps a valid target', () => {
  const resolution = core.resolveTargets('ko', 'en', OPTIONS);
  assert.deepEqual(resolution.disabled, { ko: true, en: false, ja: false, zh: false, de: false });
  assert.equal(resolution.target, 'en');
});

test('resolveTargets falls back to en when the Korean source still points at ko', () => {
  assert.equal(core.resolveTargets('ko', 'ko', OPTIONS).target, 'en');
});

test('resolveTargets falls back to ko when a non-Korean source points at a non-Korean target', () => {
  assert.equal(core.resolveTargets('en', 'ja', OPTIONS).target, 'ko');
  assert.equal(core.resolveTargets('de', 'zh', OPTIONS).target, 'ko');
});

test('swapLanguages exchanges the source and target values', () => {
  assert.deepEqual(core.swapLanguages('ko', 'en'), { source: 'en', target: 'ko' });
  assert.deepEqual(core.swapLanguages('ja', 'ko'), { source: 'ko', target: 'ja' });
});

test('swapLanguages keeps a valid pair after restrictTarget runs', () => {
  const swapped = core.swapLanguages('ko', 'ja');
  const resolution = core.resolveTargets(swapped.source, swapped.target, OPTIONS);
  assert.equal(resolution.disabled[resolution.target], false);
  assert.equal(resolution.target, 'ko');
});

test('selectState keeps a supported ?state= value', () => {
  for (const state of ['empty', 'input', 'result', 'error', 'limit']) {
    assert.equal(core.selectState(state, core.STATE_VALUES), state);
  }
});

test('selectState falls back to empty for a missing or unsupported ?state=', () => {
  assert.equal(core.selectState(null, core.STATE_VALUES), 'empty');
  assert.equal(core.selectState(undefined, core.STATE_VALUES), 'empty');
  assert.equal(core.selectState('', core.STATE_VALUES), 'empty');
  assert.equal(core.selectState('done', core.STATE_VALUES), 'empty');
});

test('declared source languages match the preview state values', () => {
  assert.deepEqual(core.SOURCE_LANGUAGES, OPTIONS);
  assert.deepEqual(core.STATE_VALUES, ['empty', 'input', 'result', 'error', 'limit']);
});
