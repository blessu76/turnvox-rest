(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.turnvoxTranslate = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SOURCE_LANGUAGES = ['ko', 'en', 'ja', 'zh', 'de'];
  const STATE_VALUES = ['empty', 'input', 'result', 'error', 'limit'];

  // Only Korean and the four non-Korean languages are connected: when Korean is
  // the source the target must be non-Korean, and vice versa.
  function isDisabledTarget(sourceValue, optionValue) {
    return (sourceValue === 'ko') === (optionValue === 'ko');
  }

  function resolveTargets(sourceValue, targetValue, optionValues) {
    const disabled = {};
    for (const value of optionValues) {
      disabled[value] = isDisabledTarget(sourceValue, value);
    }
    const resolved = disabled[targetValue] ? (sourceValue === 'ko' ? 'en' : 'ko') : targetValue;
    return { disabled, target: resolved };
  }

  function swapLanguages(sourceValue, targetValue) {
    return { source: targetValue, target: sourceValue };
  }

  // An unsupported or missing ?state= falls back to 'empty'; anything else is kept.
  function selectState(requested, supported) {
    return supported.includes(requested) ? requested : 'empty';
  }

  return { SOURCE_LANGUAGES, STATE_VALUES, isDisabledTarget, resolveTargets, swapLanguages, selectState };
});
