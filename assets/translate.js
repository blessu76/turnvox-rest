(() => {
  const core = globalThis.turnvoxTranslate;
  const tool = document.querySelector('#translation');
  const statePicker = document.querySelector('#preview-state');
  const source = tool.querySelector('#source-language');
  const target = tool.querySelector('#target-language');
  const input = tool.querySelector('#source-text');
  const result = tool.querySelector('#result');
  const notice = tool.querySelector('#notice');
  const submit = tool.querySelector('#submit');
  const copy = tool.querySelector('#copy');
  const copyFeedback = tool.querySelector('#copy-feedback');
  const sample = {
    ko: '창가 자리가 있나요?\n두 명이에요.',
    en: 'Is there a table by the window?\nThere are two of us.',
    ja: '窓際の席はありますか？\n二人です。',
    zh: '有靠窗的座位吗？\n我们有两个人。',
    de: 'Gibt es einen Tisch am Fenster?\nWir sind zu zweit.',
  };

  function setState(state) {
    const hasResult = state === 'result';
    const hasNotice = state === 'error' || state === 'limit';
    statePicker.value = state;
    result.textContent = hasResult ? sample[target.value] : result.dataset.empty;
    result.classList.toggle('placeholder', !hasResult);
    result.lang = hasResult ? target.value : document.documentElement.lang;
    copy.hidden = !hasResult;
    copyFeedback.textContent = '';
    notice.hidden = !hasNotice;
    notice.dataset.kind = state;
    notice.textContent = hasNotice ? notice.dataset[state] : '';
    submit.textContent = state === 'error' ? submit.dataset.retry : submit.dataset.translate;
    submit.disabled = !input.value.trim() || state === 'limit';
  }

  function restrictTarget() {
    const optionValues = Array.from(target.options, option => option.value);
    const resolution = core.resolveTargets(source.value, target.value, optionValues);
    for (const option of target.options) {
      option.disabled = resolution.disabled[option.value];
    }
    target.value = resolution.target;
    input.lang = source.value;
  }

  function showSample(state) {
    input.value = state === 'empty' ? '' : sample[source.value];
    setState(state);
  }

  function onEdit() {
    setState(input.value.trim() ? 'input' : 'empty');
  }

  tool.addEventListener('submit', event => {
    event.preventDefault();
    if (input.value === sample[source.value]) {
      setState('result');
    } else if (input.value.trim()) {
      setState('error');
      notice.textContent = notice.dataset.demo;
    }
  });

  source.addEventListener('change', () => {
    restrictTarget();
    onEdit();
  });
  target.addEventListener('change', onEdit);
  input.addEventListener('input', onEdit);
  tool.querySelector('#swap').addEventListener('click', () => {
    const swapped = core.swapLanguages(source.value, target.value);
    source.value = swapped.source;
    target.value = swapped.target;
    restrictTarget();
    onEdit();
  });
  statePicker.addEventListener('change', () => showSample(statePicker.value));
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(result.textContent);
      copyFeedback.textContent = copyFeedback.dataset.success;
    } catch {
      copyFeedback.textContent = copyFeedback.dataset.error;
    }
  });

  restrictTarget();
  const requested = new URLSearchParams(location.search).get('state');
  const supported = Array.from(statePicker.options, option => option.value);
  showSample(core.selectState(requested, supported));
})();
