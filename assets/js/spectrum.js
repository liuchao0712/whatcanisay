import { copyText } from './utils.js';

const PALETTES = [
  ['#FF5A36', '#FFCC4D', '#D7FF4A'],
  ['#2D4BFF', '#8B5CFF', '#FF8DB3'],
  ['#00C2A8', '#CDFF5C', '#FFCD54'],
  ['#FF6B6B', '#F7B267', '#7A5CFF'],
  ['#F2E8DC', '#FF4D2E', '#1A1A18'],
  ['#5EEAD4', '#818CF8', '#F0ABFC'],
  ['#FF5A36', '#2D4BFF', '#FFF1DA'],
  ['#B8FF5A', '#00B5A5', '#074E4A'],
];

const LAYOUTS = {
  bloom: [[16, 18, 76], [85, 25, 68], [50, 103, 74]],
  drift: [[2, 96, 72], [96, 10, 74], [53, 47, 62]],
  halo: [[50, 46, 72], [9, 94, 68], [91, 92, 68]],
};
const LAYOUT_ORDER = ['bloom', 'drift', 'halo'];

function hexToRgb(hex) {
  const value = parseInt(hex.replace('#', ''), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function luminance(hex) {
  return hexToRgb(hex)
    .map((channel) => channel / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
    .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0);
}

function buildLayers(colors, layout) {
  return LAYOUTS[layout]
    .map(([x, y, r], index) => `radial-gradient(${r}% ${r}% at ${x}% ${y}%, ${colors[index]} 0%, transparent 70%)`)
    .join(', ');
}

function buildCss(colors, layout) {
  const layers = LAYOUTS[layout]
    .map(([x, y, r], index) => `radial-gradient(${r}% ${r}% at ${x}% ${y}%, ${colors[index]} 0%, transparent 70%)`)
    .join(',\n    ');
  return `background:\n    ${layers};\n  background-color: #11100e;`;
}

export function initSpectrum() {
  const dialog = document.getElementById('spectrum-dialog');
  if (!dialog) return;

  const preview = dialog.querySelector('[data-spectrum-preview]');
  const colorInputs = Array.from(dialog.querySelectorAll('[data-spectrum-color]'));
  const hexOutputs = Array.from(dialog.querySelectorAll('[data-spectrum-hex]'));
  const layoutButtons = Array.from(dialog.querySelectorAll('[data-spectrum-layout]'));
  const shuffleButton = dialog.querySelector('[data-spectrum-shuffle]');
  const copyButton = dialog.querySelector('[data-spectrum-copy]');
  const copyLabel = copyButton ? copyButton.querySelector('[data-copy-label]') : null;
  const codeElement = dialog.querySelector('[data-spectrum-code]');

  const state = {
    paletteIndex: 0,
    colors: [...PALETTES[0]],
    layout: 'bloom',
  };
  let copyResetTimer = 0;

  function render() {
    const layers = buildLayers(state.colors, state.layout);
    preview.style.background = layers;
    preview.style.backgroundColor = '#11100e';
    preview.classList.toggle('is-light', luminance(state.colors[0]) * 0.45 + luminance(state.colors[1]) * 0.35 + luminance(state.colors[2]) * 0.2 > 0.5);

    colorInputs.forEach((input, index) => {
      input.value = state.colors[index].toLowerCase();
      if (hexOutputs[index]) hexOutputs[index].textContent = state.colors[index];
    });
    layoutButtons.forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.spectrumLayout === state.layout ? 'true' : 'false');
    });
    if (codeElement) codeElement.textContent = buildCss(state.colors, state.layout);
  }

  colorInputs.forEach((input, index) => {
    input.addEventListener('input', () => {
      state.colors[index] = input.value.toUpperCase();
      render();
    });
  });

  layoutButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const layout = button.dataset.spectrumLayout;
      if (!LAYOUTS[layout]) return;
      state.layout = layout;
      render();
    });
  });

  if (shuffleButton) {
    shuffleButton.addEventListener('click', () => {
      state.paletteIndex = (state.paletteIndex + 1) % PALETTES.length;
      state.colors = [...PALETTES[state.paletteIndex]];
      const layoutIndex = (LAYOUT_ORDER.indexOf(state.layout) + 1) % LAYOUT_ORDER.length;
      state.layout = LAYOUT_ORDER[layoutIndex];
      render();
    });
  }

  if (copyButton) {
    copyButton.addEventListener('click', async () => {
      const copied = await copyText(buildCss(state.colors, state.layout));
      copyButton.classList.toggle('is-done', copied);
      if (copyLabel) copyLabel.textContent = copied ? '已复制 ✓' : '复制失败，请手动复制';
      window.clearTimeout(copyResetTimer);
      copyResetTimer = window.setTimeout(() => {
        copyButton.classList.remove('is-done');
        if (copyLabel) copyLabel.textContent = '复制 CSS';
      }, 2200);
    });
  }

  render();
}
