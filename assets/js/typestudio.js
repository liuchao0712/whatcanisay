const QUOTES = [
  '保持好奇，继续创造。',
  '慢一点，也没关系。',
  '把今天过成喜欢的样子。',
  '先做出来，再慢慢变好。',
  '做一个有意思的人。',
  'Make it real.',
  'Stay curious. Keep making.',
  '答案，藏在动手之后。',
];

export function initTypeStudio() {
  const dialog = document.getElementById('type-dialog');
  if (!dialog) return;

  const preview = dialog.querySelector('[data-type-preview]');
  const input = dialog.querySelector('[data-type-input]');
  const output = dialog.querySelector('[data-type-output]');
  const count = dialog.querySelector('[data-type-count]');
  const styleButtons = Array.from(dialog.querySelectorAll('[data-type-style]'));
  const shuffleButton = dialog.querySelector('[data-type-shuffle]');

  const state = { style: 'song', quoteIndex: 0 };

  function render() {
    const raw = input.value;
    const text = raw.trim() || '写下你的第一句话。';
    const length = Array.from(text).length;
    output.textContent = text;
    preview.dataset.style = state.style;
    preview.dataset.length = length > 28 ? 'xl' : length > 15 ? 'lg' : 'md';
    if (count) count.textContent = `${length} CHARACTER${length === 1 ? '' : 'S'}`;
    styleButtons.forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.typeStyle === state.style ? 'true' : 'false');
    });
  }

  input.addEventListener('input', render);

  styleButtons.forEach((button) => {
    button.addEventListener('click', () => {
      state.style = button.dataset.typeStyle;
      render();
    });
  });

  if (shuffleButton) {
    shuffleButton.addEventListener('click', () => {
      state.quoteIndex = (state.quoteIndex + 1) % QUOTES.length;
      input.value = QUOTES[state.quoteIndex];
      render();
    });
  }

  render();
}
