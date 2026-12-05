import '@fontsource-variable/noto-serif-sc/wght.css';
import '@fontsource-variable/cormorant-garamond/wght.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './style.css';
import gsap from 'gsap';
import { CoinWorld } from './three/scene.js';
import { getHexagram, lineName } from './data/hexagrams.js';
import { audio } from './audio/audio.js';

const $ = (selector) => document.querySelector(selector);

const els = {
  html: document.documentElement,
  panel: $('#panel'),
  hexLines: $('#hexLines'),
  count: $('#count'),
  statusMain: $('#statusMain'),
  statusSub: $('#statusSub'),
  progressBar: $('#progressBar'),
  panelState: $('#panelState'),
  liveStatus: $('#liveStatus'),
  castDetail: $('#castDetail'),
  castBtn: $('#castBtn'),
  castLabel: $('#castLabel'),
  castEn: $('.cast-en'),
  coinsReadout: $('#coinsReadout'),
  question: $('#question'),
  reading: $('#reading'),
  readingInner: $('.reading-inner'),
  closeReading: $('#closeReading'),
  primaryName: $('#primaryName'),
  primaryMeta: $('#primaryMeta'),
  primaryQuote: $('#primaryQuote'),
  primaryReading: $('#primaryReading'),
  primaryKeys: $('#primaryKeys'),
  primaryDiagram: $('#primaryDiagram'),
  turningBlock: $('#turningBlock'),
  changingLines: $('#changingLines'),
  secondaryName: $('#secondaryName'),
  secondaryMeta: $('#secondaryMeta'),
  secondaryDiagram: $('#secondaryDiagram'),
  turningNote: $('#turningNote'),
  stillBlock: $('#stillBlock'),
  questionEcho: $('#questionEcho'),
  againBtn: $('#againBtn'),
  reviewBtn: $('#reviewBtn'),
  copyBtn: $('#copyBtn'),
  sealFlash: $('#sealFlash'),
  toast: $('#toast'),
  methodDialog: $('#methodDialog'),
  methodBtn: $('#methodBtn'),
  methodClose: $('#methodClose'),
  methodEnter: $('#methodEnter'),
  soundBtn: $('#soundBtn'),
  soundText: $('#soundText'),
};

const SLOT_LABELS = ['初', '二', '三', '四', '五', '上'];
const POSITIONS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
const ORDINALS = ['第一', '第二', '第三', '第四', '第五', '第六'];
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

const state = {
  lines: [],
  casting: false,
  finished: false,
  question: '',
  muted: false,
  readingOpen: false,
};

let world;

/**
 * 建 3D 场景。WebGL 不可用时退成一个空壳：
 * 摇卦流程与卦象解读照常，只是没有铜钱落桌的动画。
 */
function createWorld(canvas) {
  try {
    return new CoinWorld(canvas);
  } catch (error) {
    console.warn('[coin-oracle] 3D 场景启动失败，已降级为纯卦象模式。', error);
    els.html.classList.add('no-webgl');
    return {
      onImpact: null,
      onCastStart: null,
      toss(backs) {
        this.onCastStart?.();
        return new Promise((resolve) => {
          setTimeout(() => {
            backs.forEach((back, index) => this.onImpact?.(index, Boolean(back)));
            resolve(false);
          }, 780);
        });
      },
      finish() {},
      reset() {},
    };
  }
}

function cnNumber(n) {
  if (n <= 10) return n === 10 ? '十' : CN[n];
  if (n < 20) return `十${CN[n % 10]}`;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${CN[tens]}十${ones ? CN[ones] : ''}`;
}

function resolveLine(backs) {
  const count = backs.reduce((sum, value) => sum + value, 0);
  const table = {
    3: { value: 9, yang: true, changing: true, title: '老阳', note: '三背为老阳，阳极将变。' },
    2: { value: 8, yang: false, changing: false, title: '少阴', note: '两背一字为少阴，静而不变。' },
    1: { value: 7, yang: true, changing: false, title: '少阳', note: '一背两字为少阳，静而不变。' },
    0: { value: 6, yang: false, changing: true, title: '老阴', note: '三字为老阴，阴极将变。' },
  };
  return { ...table[count], backs: count };
}

function comboNames(backs) {
  return ['三字', '一背两字', '两背一字', '三背'][backs];
}

function buildHexSlots() {
  els.hexLines.innerHTML = SLOT_LABELS.map((label, index) => (
    `<li class="hex-line is-empty" data-line="${index}">
      <span class="line-tag">${label}</span>
      <span class="line-draw" aria-hidden="true"><i></i><i></i></span>
      <span class="line-read">—</span>
    </li>`
  )).join('');
}

function resetChips(animate = true) {
  [...els.coinsReadout.children].forEach((chip, index) => {
    chip.classList.remove('is-back', 'is-face');
    chip.classList.add('is-empty');
    chip.querySelector('b').textContent = '—';
    chip.querySelector('em').textContent = '待落';
    if (animate) {
      gsap.fromTo(chip, { scale: 0.94, opacity: 0.6 }, {
        scale: 1,
        opacity: 1,
        duration: 0.45,
        delay: index * 0.04,
        ease: 'power2.out',
      });
    }
  });
}

function setChip(index, back) {
  const chip = els.coinsReadout.children[index];
  if (!chip) return;
  chip.classList.remove('is-empty');
  chip.classList.toggle('is-back', back);
  chip.classList.toggle('is-face', !back);
  chip.querySelector('b').textContent = back ? '背' : '字';
  chip.querySelector('em').textContent = back ? '阳' : '阴';
  gsap.fromTo(chip, { scale: 0.86 }, { scale: 1, duration: 0.5, ease: 'back.out(2.2)' });
}

function renderLine(index, outcome) {
  const li = els.hexLines.querySelector(`[data-line="${index}"]`);
  if (!li) return;
  li.classList.remove('is-empty');
  li.classList.add('is-filled', outcome.yang ? 'is-yang' : 'is-yin');
  li.classList.toggle('is-changing', outcome.changing);
  li.querySelector('.line-read').textContent = `${outcome.value} · ${outcome.title}`;

  const bars = li.querySelectorAll('.line-draw i');
  gsap.fromTo(bars, { scaleX: 0.001, opacity: 0.4 }, {
    scaleX: 1,
    opacity: 1,
    duration: 0.85,
    stagger: 0.09,
    ease: 'power3.out',
    clearProps: 'opacity',
  });
  gsap.fromTo(li, { opacity: 0.45 }, { opacity: 1, duration: 0.7, ease: 'power2.out', clearProps: 'opacity' });
}

function resetHexSlots() {
  [...els.hexLines.children].forEach((li) => {
    li.classList.remove('is-filled', 'is-yang', 'is-yin', 'is-changing');
    li.classList.add('is-empty');
    const read = li.querySelector('.line-read');
    if (read) read.textContent = '—';
    gsap.set(li.querySelectorAll('.line-draw i'), { clearProps: 'transform,opacity' });
  });
}

function pulse(el) {
  if (!el) return;
  gsap.fromTo(el, { opacity: 0.25, y: 5 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' });
}

function diagramMarkup(lines, changingFlags) {
  return lines.map((yang, index) => {
    const classes = ['d-line', yang ? 'is-yang' : 'is-yin'];
    if (changingFlags && changingFlags[index]) classes.push('is-changing');
    return `<div class="${classes.join(' ')}"><i></i><i></i></div>`;
  }).join('');
}

function between(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enableCastButton() {
  els.castBtn.disabled = false;
  els.castBtn.classList.remove('is-busy');
  els.castBtn.removeAttribute('aria-busy');
}

function disableCastButton() {
  els.castBtn.disabled = true;
  els.castBtn.classList.add('is-busy');
  els.castBtn.setAttribute('aria-busy', 'true');
}

async function castRound() {
  if (state.casting || state.readingOpen) return;
  if (state.finished) {
    resetAll();
    await between(360);
  }
  if (state.lines.length >= 6) return;

  audio.init();
  state.casting = true;
  disableCastButton();
  resetChips();

  const lineIndex = state.lines.length;
  els.castLabel.textContent = '落定';
  els.liveStatus.textContent = '铜钱离手，听它落定。';
  els.castDetail.textContent = `${ORDINALS[lineIndex]}掷 · ${POSITIONS[lineIndex]}`;
  els.statusMain.textContent = '铜钱正在落定';
  els.statusSub.textContent = '三枚落定，这一爻才会显现。';
  els.panelState.textContent = 'CASTING';

  const backs = [0, 1, 2].map(() => (Math.random() < 0.5 ? 1 : 0));
  const outcome = resolveLine(backs);

  await world.toss(backs);
  state.lines.push(outcome);
  state.casting = false;

  renderLine(lineIndex, outcome);
  els.count.textContent = String(state.lines.length);
  els.progressBar.style.width = `${(state.lines.length / 6) * 100}%`;
  els.statusMain.textContent = `${lineName(lineIndex + 1, outcome.yang)} · ${outcome.title}`;
  els.statusSub.textContent = outcome.note;
  els.liveStatus.textContent = `${comboNames(outcome.backs)} · ${outcome.title}`;
  pulse(els.liveStatus);
  pulse(els.statusMain);
  audio.playLine(outcome.changing);

  enableCastButton();
  els.castLabel.textContent = '再摇';
  els.castEn.textContent = 'CAST';
  els.panelState.textContent = 'READY';

  if (state.lines.length === 6) {
    await finishRound();
    return;
  }

  els.castDetail.textContent = `下一掷 · ${POSITIONS[state.lines.length]}`;
}

async function finishRound() {
  state.finished = true;
  state.casting = true;
  disableCastButton();
  els.castLabel.textContent = '已成';
  els.castEn.textContent = 'SEALED';
  els.castDetail.textContent = '六爻既成 · 卦象已定';
  els.panelState.textContent = 'SEALED';
  els.liveStatus.textContent = '六爻既成，卦象已定。';
  pulse(els.liveStatus);
  els.statusMain.textContent = '六爻既成';
  els.statusSub.textContent = '卦象已定，正在为你展开。';

  await between(560);
  world.finish();
  await playSeal();
  state.casting = false;
  openReading();
}

function buildReading() {
  const primaryLines = state.lines.map((line) => line.yang);
  const changingFlags = state.lines.map((line) => line.changing);
  const changedLines = state.lines.map((line) => (line.changing ? !line.yang : line.yang));
  const primary = getHexagram(primaryLines);
  const secondary = changingFlags.some(Boolean) ? getHexagram(changedLines) : null;
  if (!primary) return false;

  els.primaryName.textContent = primary.name;
  els.primaryMeta.textContent = `${primary.upperName}上 · ${primary.lowerName}下 · 第${cnNumber(primary.no)}卦`;
  els.primaryQuote.textContent = primary.quote;
  els.primaryReading.textContent = primary.reading;
  els.primaryKeys.innerHTML = primary.keys.map((key) => `<li>${key}</li>`).join('');
  els.primaryDiagram.innerHTML = diagramMarkup(primaryLines, changingFlags);

  if (secondary) {
    const names = state.lines
      .map((line, index) => (line.changing ? lineName(index + 1, line.yang) : null))
      .filter(Boolean);
    const count = names.length;
    els.turningBlock.hidden = false;
    els.stillBlock.hidden = true;
    els.changingLines.textContent = `${names.join(' · ')} · ${cnNumber(count)}爻动`;
    els.secondaryName.textContent = secondary.name;
    els.secondaryMeta.textContent = `${secondary.upperName}上 · ${secondary.lowerName}下 · 第${cnNumber(secondary.no)}卦`;
    els.secondaryDiagram.innerHTML = diagramMarkup(changedLines, null);
    els.turningNote.textContent = '动爻翻转为之卦。先看本卦的当下，再看它要去的方向；两象之间，就是事态的转折。';
  } else {
    els.turningBlock.hidden = true;
    els.stillBlock.hidden = false;
    els.stillBlock.querySelector('p:not(.block-label)').textContent = '六爻无变，是为静卦。守住本象，不必向外另求一个答案。';
  }

  const question = state.question.trim();
  if (question) {
    els.questionEcho.hidden = false;
    els.questionEcho.textContent = '';
    const label = document.createElement('span');
    label.textContent = '所问 · ';
    els.questionEcho.append(label, document.createTextNode(question));
  } else {
    els.questionEcho.hidden = true;
    els.questionEcho.textContent = '';
  }

  return true;
}

function composeShareText() {
  const primaryLines = state.lines.map((line) => line.yang);
  const primary = getHexagram(primaryLines);
  if (!primary) return '';

  const changedLines = state.lines.map((line) => (line.changing ? !line.yang : line.yang));
  const hasChanging = state.lines.some((line) => line.changing);
  const secondary = hasChanging ? getHexagram(changedLines) : null;

  const rows = ['真·铜钱摇卦'];
  const question = state.question.trim();
  if (question) rows.push(`所问：${question}`);
  rows.push(`本卦：${primary.name}（${primary.upperName}上 · ${primary.lowerName}下 · 第${cnNumber(primary.no)}卦）`);
  rows.push(`卦辞：${primary.quote}`);
  rows.push(`象外：${primary.reading}`);

  if (secondary) {
    const names = state.lines
      .map((line, index) => (line.changing ? lineName(index + 1, line.yang) : null))
      .filter(Boolean);
    rows.push(`动爻：${names.join('、')}`);
    rows.push(`之卦：${secondary.name}（${secondary.upperName}上 · ${secondary.lowerName}下）`);
  } else {
    rows.push('静卦：六爻无变，守本象即可。');
  }

  rows.push(`六爻（自下而上）：${state.lines.map((line) => line.value).join(' · ')}`);
  return rows.join('\n');
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    // 非安全上下文或被拒绝，走下面的兜底
  }

  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0';
  document.body.append(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch (error) {
    copied = false;
  }
  area.remove();
  return copied;
}

function openReading() {
  if (!buildReading()) {
    showToast('卦象未成，请再摇一卦');
    return;
  }

  state.readingOpen = true;
  els.reading.hidden = false;
  els.reading.scrollTop = 0;

  const sections = els.reading.querySelectorAll(
    '.reading-hero, .quote-block, .reading-body, .turning-block:not([hidden]), .still-block:not([hidden]), .question-echo:not([hidden]), .reading-actions',
  );
  const bars = els.primaryDiagram.querySelectorAll('.d-line i');
  const secondaryBars = els.secondaryDiagram.querySelectorAll('.d-line i');
  const tl = gsap.timeline();
  tl.fromTo(els.reading, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: 'power1.out' });
  tl.fromTo(els.readingInner, { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 0.95, ease: 'power3.out' }, 0.02);
  tl.fromTo(sections, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'power2.out' }, 0.2);
  tl.fromTo(bars, { scaleX: 0.001 }, { scaleX: 1, duration: 0.55, stagger: 0.04, ease: 'power2.out' }, 0.3);
  if (secondaryBars.length) {
    tl.fromTo(secondaryBars, { scaleX: 0.001 }, { scaleX: 1, duration: 0.5, stagger: 0.04, ease: 'power2.out' }, 0.62);
  }
  tl.call(() => els.closeReading.focus({ preventScroll: true }), null, 0.6);
}

function closeReading(after) {
  if (!state.readingOpen) {
    after?.();
    return;
  }
  state.readingOpen = false;
  const tl = gsap.timeline({
    onComplete: () => {
      els.reading.hidden = true;
      gsap.set(els.reading, { clearProps: 'opacity' });
      gsap.set(els.readingInner, { clearProps: 'transform,opacity' });
      if (state.finished) {
        enableCastButton();
        els.castLabel.textContent = '再摇';
        els.castEn.textContent = 'AGAIN';
        els.castDetail.textContent = '六爻既成 · 可再摇一卦';
        els.panelState.textContent = 'SEALED';
        els.statusMain.textContent = '六爻既成';
        els.statusSub.textContent = '回看爻象，或再摇一卦。';
        els.liveStatus.textContent = '六爻既成，卦象已定。';
      }
      els.castBtn.focus({ preventScroll: true });
      after?.();
    },
  });
  tl.to(els.readingInner, { y: 26, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0);
  tl.to(els.reading, { opacity: 0, duration: 0.38, ease: 'power1.in' }, 0.06);
}

function resetAll() {
  state.lines = [];
  state.finished = false;
  state.casting = false;
  state.readingOpen = false;

  if (els.reading) {
    els.reading.hidden = true;
    gsap.set(els.reading, { clearProps: 'opacity' });
    gsap.set(els.readingInner, { clearProps: 'transform,opacity' });
  }

  resetHexSlots();
  resetChips();
  els.count.textContent = '0';
  els.progressBar.style.width = '0%';
  els.statusMain.textContent = '尚未起卦';
  els.statusSub.textContent = '按下摇卦，第一爻自下而生。';
  els.liveStatus.textContent = '静心，默念所问';
  els.castDetail.textContent = '第一掷 · 初爻';
  els.castLabel.textContent = '摇卦';
  els.castEn.textContent = 'CAST';
  els.panelState.textContent = 'READY';
  enableCastButton();
  world.reset();
  audio.playReset();
  els.castBtn.focus({ preventScroll: true });
  gsap.fromTo(els.panel, { opacity: 0.4 }, { opacity: 1, duration: 0.7, ease: 'power2.out' });
}

function playSeal() {
  return new Promise((resolve) => {
    const spans = els.sealFlash.querySelectorAll('span');
    gsap.set(els.sealFlash, { opacity: 0 });
    gsap.set(spans, { scale: 1.55, opacity: 0, filter: 'blur(16px)' });
    els.sealFlash.classList.add('is-showing');
    audio.playSeal();

    const tl = gsap.timeline({
      onComplete: () => {
        els.sealFlash.classList.remove('is-showing');
        gsap.set(els.sealFlash, { clearProps: 'opacity' });
        gsap.set(spans, { clearProps: 'all' });
        resolve();
      },
    });
    tl.to(els.sealFlash, { opacity: 1, duration: 0.24, ease: 'power1.out' })
      .to(spans, {
        scale: 1,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
      }, 0.03)
      .to(spans, { scale: 1.03, duration: 0.55, ease: 'power1.inOut' }, 0.65)
      .to(els.sealFlash, { opacity: 0, duration: 0.48, ease: 'power2.in' }, 1.1)
      .to(spans, { scale: 1.22, opacity: 0, duration: 0.48, ease: 'power2.in' }, 1.1);
  });
}

let toastTimer = null;
function showToast(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2400);
}

function initSound() {
  els.soundBtn.addEventListener('click', () => {
    audio.init();
    const muted = !state.muted;
    state.muted = muted;
    audio.setMuted(muted);
    els.soundBtn.classList.toggle('is-muted', muted);
    els.soundBtn.setAttribute('aria-pressed', String(!muted));
    els.soundBtn.setAttribute('aria-label', muted ? '开启声音' : '关闭声音');
    els.soundText.textContent = muted ? '静' : '声';
    showToast(muted ? '已静音 · 只余一室清寂' : '声音已开');
  });
}

function initMethod() {
  const open = () => {
    if (els.methodDialog.open) return;
    els.methodDialog.showModal();
    const inner = els.methodDialog.querySelector('.method-inner');
    gsap.fromTo(inner, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' });
    els.methodClose.focus({ preventScroll: true });
  };

  const close = (after) => {
    const inner = els.methodDialog.querySelector('.method-inner');
    gsap.to(inner, {
      opacity: 0,
      y: 12,
      duration: 0.24,
      ease: 'power2.in',
      onComplete: () => {
        els.methodDialog.close();
        gsap.set(inner, { clearProps: 'opacity,transform' });
        after?.();
      },
    });
  };

  els.methodBtn.addEventListener('click', open);
  els.methodClose.addEventListener('click', () => close());
  els.methodEnter.addEventListener('click', () => close(() => els.castBtn.focus({ preventScroll: true })));
  els.methodDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  els.methodDialog.addEventListener('click', (event) => {
    if (event.target === els.methodDialog) close();
  });
}

function initIntro() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    gsap.set('.m-enter', { opacity: 1, y: 0 });
    gsap.set('.line-mask > span', { y: '0%' });
    return;
  }

  const tl = gsap.timeline({ delay: 0.12 });
  tl.to('.m-enter', {
    opacity: 1,
    y: 0,
    duration: 1.1,
    ease: 'power3.out',
    stagger: 0.085,
  }, 0);
  tl.to('.line-mask > span', {
    y: '0%',
    duration: 1.15,
    ease: 'power3.out',
    stagger: 0.1,
  }, 0.25);
}

function init() {
  buildHexSlots();
  resetChips(false);
  initSound();
  initMethod();

  world = createWorld($('#world'));
  world.onImpact = (index, back) => {
    const pan = (index - 1) * 0.38;
    audio.playClink(0.85 + Math.random() * 0.35, pan);
    audio.playThud(pan * 0.6);
    setChip(index, back);
  };
  world.onCastStart = () => audio.playShake();

  els.castBtn.addEventListener('click', castRound);
  els.question.addEventListener('input', () => {
    state.question = els.question.value;
  });
  els.question.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      els.question.blur();
      castRound();
    }
  });

  els.againBtn.addEventListener('click', () => closeReading(() => resetAll()));
  els.reviewBtn.addEventListener('click', () => closeReading());
  els.copyBtn.addEventListener('click', async () => {
    const text = composeShareText();
    if (!text) {
      showToast('卦象未成，无从可抄');
      return;
    }
    const copied = await copyText(text);
    showToast(copied ? '卦象已抄下，可粘贴到任何地方' : '复制被拦下了，请手动选取文字');
  });
  els.closeReading.addEventListener('click', () => closeReading());
  els.reading.addEventListener('click', (event) => {
    if (event.target === els.reading) closeReading();
  });

  window.addEventListener('keydown', (event) => {
    const active = document.activeElement;
    const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');
    if (event.code === 'Space' && !typing && !els.methodDialog.open && !state.readingOpen) {
      event.preventDefault();
      if (!state.casting) castRound();
    }
    if (event.key === 'Escape' && state.readingOpen) {
      event.preventDefault();
      closeReading();
    }
  });

  const unlock = () => audio.init();
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  requestAnimationFrame(() => {
    els.html.classList.add('is-ready');
    els.html.classList.remove('is-booting');
    initIntro();
  });
}

init();
