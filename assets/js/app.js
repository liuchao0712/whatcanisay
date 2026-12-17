import { initFlow } from './flow.js';
import { initSpectrum } from './spectrum.js';
import { initTypeStudio } from './typestudio.js';
import { clamp, copyText, finePointer, prefersReducedMotion, showToast } from './utils.js';

const root = document.documentElement;
const main = document.querySelector('main');
const reducedMotion = prefersReducedMotion();

/* ── Theme ───────────────────────────────────────────────────────────── */
const themeMeta = document.querySelector('meta[name="theme-color"]');
const themeButtons = Array.from(document.querySelectorAll('[data-theme-toggle]'));

function syncThemeUi() {
  const dark = root.dataset.theme === 'dark';
  themeButtons.forEach((button) => {
    const label = dark ? '切换到日间模式' : '切换到夜间模式';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  });
  if (themeMeta) themeMeta.setAttribute('content', dark ? '#141310' : '#f3efe5');
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  try {
    localStorage.setItem('lc-theme', theme);
  } catch (error) {
    // Private browsing may block storage; the theme still works for this visit.
  }
  syncThemeUi();
}

function toggleTheme(point) {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const x = point && Number.isFinite(point.x) ? point.x : window.innerWidth - 44;
  const y = point && Number.isFinite(point.y) ? point.y : 42;

  if (!document.startViewTransition || prefersReducedMotion()) {
    applyTheme(next);
    return;
  }

  try {
    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready
      .then(() => {
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 620, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => {});
  } catch (error) {
    applyTheme(next);
  }
}

themeButtons.forEach((button) => {
  button.addEventListener('click', (event) => {
    toggleTheme({ x: event.clientX, y: event.clientY });
  });
});
syncThemeUi();

/* ── Live clock (UTC+8) ──────────────────────────────────────────────── */
const clockElement = document.querySelector('[data-clock]');
if (clockElement) {
  const clockFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const updateClock = () => {
    clockElement.textContent = clockFormat.format(new Date());
  };
  updateClock();
  window.setInterval(updateClock, 1000);
}

/* ── Platform-aware shortcut label ───────────────────────────────────── */
const isApple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
document.querySelectorAll('[data-shortcut-label]').forEach((element) => {
  element.textContent = isApple ? '⌘ K' : 'Ctrl K';
});

/* ── Scroll progress, condensed header & scrollspy ──────────────────── */
const header = document.querySelector('[data-header]');
const progressBar = document.querySelector('[data-scroll-progress]');
const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
const pageSections = Array.from(document.querySelectorAll('main section[id]'));
let scrollTicking = false;

function updateScrollUi() {
  scrollTicking = false;
  const y = window.scrollY;
  if (header) header.classList.toggle('is-scrolled', y > 24);

  if (progressBar) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
  }

  let activeId = 'home';
  const triggerLine = window.innerHeight * 0.36;
  pageSections.forEach((section) => {
    if (section.getBoundingClientRect().top <= triggerLine) activeId = section.id;
  });
  navLinks.forEach((link) => {
    if (link.getAttribute('href') === `#${activeId}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function requestScrollUpdate() {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(updateScrollUi);
}

window.addEventListener('scroll', requestScrollUpdate, { passive: true });
window.addEventListener('resize', requestScrollUpdate, { passive: true });
window.addEventListener('load', requestScrollUpdate, { once: true });
updateScrollUi();

/* ── Reveal on scroll ────────────────────────────────────────────────── */
const revealElements = Array.from(document.querySelectorAll('[data-reveal]'));
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -6% 0px' },
  );
  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('is-visible'));
}

/* ── Mobile menu ─────────────────────────────────────────────────────── */
const menuToggle = document.querySelector('[data-menu-toggle]');
const mobileMenu = document.getElementById('mobile-menu');
let menuHideTimer = 0;

function setMenu(open, focusToggle = true) {
  if (!menuToggle || !mobileMenu) return;
  window.clearTimeout(menuHideTimer);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  document.body.classList.toggle('menu-open', open);
  if (main) main.inert = open;

  if (open) {
    mobileMenu.hidden = false;
    requestAnimationFrame(() => mobileMenu.classList.add('is-open'));
  } else {
    mobileMenu.classList.remove('is-open');
    menuHideTimer = window.setTimeout(() => {
      if (menuToggle.getAttribute('aria-expanded') === 'false') mobileMenu.hidden = true;
    }, 320);
    if (focusToggle) menuToggle.focus({ preventScroll: true });
  }
}

if (menuToggle && mobileMenu) {
  menuToggle.addEventListener('click', () => {
    setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
  });
  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (menuToggle.getAttribute('aria-expanded') === 'true') setMenu(false, false);
    });
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
    }
  });
  const desktopQuery = window.matchMedia('(min-width: 1021px)');
  const closeOnDesktop = (event) => {
    if (event.matches && menuToggle.getAttribute('aria-expanded') === 'true') setMenu(false, false);
  };
  if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', closeOnDesktop);
  else desktopQuery.addListener(closeOnDesktop);
}

/* ── Custom cursor follower ──────────────────────────────────────────── */
function initCursorFollower() {
  if (!finePointer() || prefersReducedMotion()) return;
  const follower = document.querySelector('[data-cursor-follower]');
  if (!follower) return;
  const labelElement = follower.querySelector('.cursor-follower__label');

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let currentX = targetX;
  let currentY = targetY;
  let cursorRaf = 0;
  let lastHover = null;

  function tickCursor() {
    cursorRaf = 0;
    currentX += (targetX - currentX) * 0.2;
    currentY += (targetY - currentY) * 0.2;
    follower.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
    if (Math.abs(targetX - currentX) > 0.15 || Math.abs(targetY - currentY) > 0.15) {
      cursorRaf = requestAnimationFrame(tickCursor);
    }
  }

  function queueCursor() {
    if (cursorRaf) return;
    cursorRaf = requestAnimationFrame(tickCursor);
  }

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    targetX = event.clientX;
    targetY = event.clientY;
    follower.classList.add('is-visible');
    queueCursor();

    const interactive = event.target instanceof Element
      ? event.target.closest('a, button, [data-cursor-label]')
      : null;
    if (interactive !== lastHover) {
      lastHover = interactive;
      const label = interactive && interactive.dataset.cursorLabel ? interactive.dataset.cursorLabel : '';
      follower.classList.toggle('is-active', Boolean(interactive));
      follower.classList.toggle('has-label', Boolean(label));
      if (labelElement) labelElement.textContent = label;
    }
  }, { passive: true });

  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch') follower.classList.add('is-down');
  }, { passive: true });
  document.addEventListener('pointerup', () => follower.classList.remove('is-down'), { passive: true });
  document.addEventListener('pointercancel', () => follower.classList.remove('is-down'), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => follower.classList.remove('is-visible'));
  document.documentElement.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') follower.classList.add('is-visible');
  });
  window.addEventListener('blur', () => follower.classList.remove('is-visible'));
}

/* ── Magnetic buttons, tilt cards & hero parallax ───────────────────── */
function initMagneticButtons() {
  if (!finePointer() || prefersReducedMotion()) return;
  document.querySelectorAll('[data-magnetic]').forEach((element) => {
    const reset = () => {
      element.style.setProperty('--mx', '0px');
      element.style.setProperty('--my', '0px');
    };
    element.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const rect = element.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      element.style.setProperty('--mx', `${clamp(x * 0.2, -9, 9).toFixed(2)}px`);
      element.style.setProperty('--my', `${clamp(y * 0.32, -6, 6).toFixed(2)}px`);
    }, { passive: true });
    element.addEventListener('pointerleave', reset);
    element.addEventListener('blur', reset);
  });
}

function initTiltCards() {
  if (!finePointer() || prefersReducedMotion()) return;
  document.querySelectorAll('[data-tilt]').forEach((element) => {
    const maxTilt = parseFloat(element.dataset.tiltMax) || 4;
    const reset = () => {
      ['--rx', '--ry', '--mx', '--my'].forEach((property) => element.style.removeProperty(property));
    };
    element.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const rect = element.getBoundingClientRect();
      const px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      const py = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      element.style.setProperty('--rx', `${((0.5 - py) * maxTilt).toFixed(2)}deg`);
      element.style.setProperty('--ry', `${((px - 0.5) * maxTilt).toFixed(2)}deg`);
      element.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      element.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    }, { passive: true });
    element.addEventListener('pointerleave', reset);
    element.addEventListener('pointercancel', reset);
    element.addEventListener('blur', reset);
  });
}

function initHeroParallax() {
  if (!finePointer() || prefersReducedMotion()) return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const layers = Array.from(hero.querySelectorAll('[data-depth]'));
  if (!layers.length) return;
  let parallaxRaf = 0;
  let lastX = 0;
  let lastY = 0;

  const resetLayers = () => layers.forEach((layer) => layer.style.setProperty('translate', '0px 0px'));

  const apply = () => {
    parallaxRaf = 0;
    const rect = hero.getBoundingClientRect();
    const nx = clamp((lastX - rect.left) / rect.width - 0.5, -0.5, 0.5);
    const ny = clamp((lastY - rect.top) / rect.height - 0.5, -0.5, 0.5);
    layers.forEach((layer) => {
      const depth = parseFloat(layer.dataset.depth) || 0;
      layer.style.setProperty('translate', `${(nx * depth).toFixed(2)}px ${(ny * depth).toFixed(2)}px`);
    });
  };

  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    lastX = event.clientX;
    lastY = event.clientY;
    if (!parallaxRaf) parallaxRaf = requestAnimationFrame(apply);
  }, { passive: true });
  hero.addEventListener('pointerleave', resetLayers);
  window.addEventListener('scroll', resetLayers, { passive: true });
}

/* ── Dialogs ─────────────────────────────────────────────────────────── */
const dialogs = Array.from(document.querySelectorAll('dialog'));
const spectrumDialog = document.getElementById('spectrum-dialog');
const typeDialog = document.getElementById('type-dialog');
const commandDialog = document.getElementById('command-dialog');

function openDialog(dialog, trigger, focusSelector) {
  if (!dialog || dialog.open) return;
  dialog.__trigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
  dialog.showModal();
  root.classList.add('dialog-open');
  if (focusSelector) {
    requestAnimationFrame(() => {
      const target = dialog.querySelector(focusSelector);
      if (target && dialog.open) target.focus({ preventScroll: true });
    });
  }
}

function closeDialog(dialog) {
  if (dialog && dialog.open) dialog.close();
}

dialogs.forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (!dialogs.some((item) => item.open)) root.classList.remove('dialog-open');
  });
  dialog.querySelectorAll('[data-dialog-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
});

/* ── Command palette ─────────────────────────────────────────────────── */
const commandInput = document.getElementById('command-input');
const commandItems = Array.from(document.querySelectorAll('.command-item'));
const commandEmpty = commandDialog ? commandDialog.querySelector('[data-command-empty]') : null;
let commandActiveIndex = 0;

function visibleCommandItems() {
  return commandItems.filter((item) => !item.closest('li').hidden);
}

function setCommandActive(index) {
  const items = visibleCommandItems();
  commandItems.forEach((item) => item.classList.remove('is-active'));
  if (!items.length) {
    commandActiveIndex = 0;
    return;
  }
  commandActiveIndex = (index + items.length) % items.length;
  items[commandActiveIndex].classList.add('is-active');
  items[commandActiveIndex].scrollIntoView({ block: 'nearest' });
}

function filterCommands() {
  if (!commandInput) return;
  const terms = commandInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  commandItems.forEach((item) => {
    const haystack = `${item.textContent} ${item.dataset.keywords || ''}`.toLowerCase();
    const matches = terms.every((term) => haystack.includes(term));
    item.closest('li').hidden = !matches;
    if (matches) shown += 1;
  });
  if (commandEmpty) commandEmpty.hidden = shown > 0;
  setCommandActive(0);
}

function resetCommands() {
  if (!commandInput) return;
  commandInput.value = '';
  filterCommands();
}

function goToSection(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  if (history.replaceState) history.replaceState(null, '', selector);
}

function executeCommand(command) {
  const origin = commandDialog ? commandDialog.__trigger : document.activeElement;
  if (commandDialog && commandDialog.open) commandDialog.close();

  const scrollTargets = {
    'go-home': '#home',
    'go-about': '#about',
    'go-work': '#work',
    'go-playground': '#playground',
    'go-contact': '#contact',
  };

  if (scrollTargets[command]) {
    window.setTimeout(() => goToSection(scrollTargets[command]), 40);
    return;
  }

  if (command === 'open-spectrum') {
    window.setTimeout(() => openDialog(spectrumDialog, origin), 40);
    return;
  }
  if (command === 'open-type') {
    window.setTimeout(() => openDialog(typeDialog, origin), 40);
    return;
  }
  if (command === 'toggle-theme') {
    window.setTimeout(() => toggleTheme({ x: window.innerWidth - 44, y: 42 }), 40);
    return;
  }
  if (command === 'copy-link') {
    window.setTimeout(async () => {
      const copied = await copyText(window.location.href);
      showToast(copied ? '页面链接已复制' : '复制失败，请手动复制地址栏链接');
    }, 40);
    return;
  }
  if (command === 'open-github') {
    window.setTimeout(() => {
      window.open('https://github.com/liuchao0712', '_blank', 'noopener,noreferrer');
    }, 40);
  }
}

if (commandDialog && commandInput) {
  commandInput.addEventListener('input', filterCommands);
  commandInput.addEventListener('keydown', (event) => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog(commandDialog);
      return;
    }
    const items = visibleCommandItems();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setCommandActive(commandActiveIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setCommandActive(commandActiveIndex - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (items[commandActiveIndex]) executeCommand(items[commandActiveIndex].dataset.command);
    }
  });
  commandItems.forEach((item) => {
    item.addEventListener('pointerenter', () => {
      const index = visibleCommandItems().indexOf(item);
      if (index >= 0 && index !== commandActiveIndex) setCommandActive(index);
    });
    item.addEventListener('click', () => executeCommand(item.dataset.command));
  });
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  const commandTrigger = target.closest('[data-command-open]');
  if (commandTrigger) {
    resetCommands();
    openDialog(commandDialog, commandTrigger, '#command-input');
    return;
  }

  const experimentTrigger = target.closest('[data-dialog-open]');
  if (experimentTrigger) {
    openDialog(document.getElementById(experimentTrigger.dataset.dialogOpen), experimentTrigger);
  }
});

document.addEventListener('keydown', (event) => {
  const openShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
  if (openShortcut) {
    event.preventDefault();
    if (commandDialog && commandDialog.open) {
      closeDialog(commandDialog);
    } else {
      resetCommands();
      openDialog(commandDialog, document.activeElement, '#command-input');
    }
    return;
  }

  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing) {
    const source = event.target;
    const editing = source instanceof HTMLElement && (
      source.tagName === 'INPUT' || source.tagName === 'TEXTAREA' || source.tagName === 'SELECT' || source.isContentEditable
    );
    if (editing || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    resetCommands();
    openDialog(commandDialog, document.activeElement, '#command-input');
  }
});

/* ── Copy page link ──────────────────────────────────────────────────── */
document.querySelectorAll('[data-copy-link]').forEach((button) => {
  button.addEventListener('click', async () => {
    const copied = await copyText(window.location.href);
    showToast(copied ? '页面链接已复制，去分享给朋友吧' : '复制失败，请手动复制地址栏链接');
    const label = button.querySelector('span');
    if (!label || !copied) return;
    const original = label.textContent;
    label.textContent = '已复制 ✓';
    window.setTimeout(() => {
      label.textContent = original;
    }, 1900);
  });
});

/* ── Start interactive pieces ────────────────────────────────────────── */
initCursorFollower();
initMagneticButtons();
initTiltCards();
initHeroParallax();
initFlow();
initSpectrum();
initTypeStudio();

if (reducedMotion) {
  revealElements.forEach((element) => element.classList.add('is-visible'));
}
