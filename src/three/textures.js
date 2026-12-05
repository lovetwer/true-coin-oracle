import * as THREE from 'three';

const TAU = Math.PI * 2;

function mulberry32(seed) {
  let t = seed >>> 0;
  return function random() {
    t += 0x6d2b79f5;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas2d(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function speckle(ctx, random, cx, cy, radius, count, colors, sizeMin = 0.5, sizeMax = 2.4, alphaMin = 0.025, alphaMax = 0.12) {
  for (let i = 0; i < count; i += 1) {
    const angle = random() * TAU;
    const distance = Math.sqrt(random()) * radius;
    const x = cx + Math.cos(angle) * distance;
    const y = cy + Math.sin(angle) * distance;
    const size = sizeMin + random() * (sizeMax - sizeMin);
    ctx.globalAlpha = alphaMin + random() * (alphaMax - alphaMin);
    ctx.fillStyle = colors[(random() * colors.length) | 0];
    ctx.beginPath();
    ctx.arc(x, y, size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function blob(ctx, x, y, radius, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(radius, 0.01));
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

/* ── Coin geometry constants mirrored in textures ─────────── */

const RIM_RATIO = 0.028;
const HOLE_RATIO = 0.1867;

function coinMetrics(size) {
  const c = size / 2;
  const radius = size * 0.482;
  const innerRim = radius - size * RIM_RATIO;
  const holeHalf = radius * HOLE_RATIO;
  const collarOuter = holeHalf + size * 0.028;
  const collarInner = holeHalf + size * 0.003;
  return { c, radius, innerRim, holeHalf, collarOuter, collarInner };
}

function glyphPlaces(size) {
  const c = size / 2;
  const charSize = size * 0.206;
  const offset = size * 0.302;
  return {
    c,
    charSize,
    places: [
      ['乾', c, c - offset],
      ['隆', c, c + offset],
      ['通', c + offset, c],
      ['寶', c - offset, c],
    ],
  };
}

function setGlyphFont(ctx, size, weight = 700) {
  ctx.font = `${weight} ${size}px "KaiTi", "STKaiti", "Kaiti SC", "Noto Serif SC Variable", "Songti SC", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
}

/* ── Base metal ───────────────────────────────────────────── */

function drawMetalField(ctx, c, radius, random) {
  const base = ctx.createRadialGradient(c - radius * 0.24, c - radius * 0.28, radius * 0.02, c, c, radius * 1.02);
  base.addColorStop(0, '#9d8460');
  base.addColorStop(0.32, '#8b7351');
  base.addColorStop(0.7, '#776141');
  base.addColorStop(1, '#5a4931');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, c * 2, c * 2);

  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, radius, 0, TAU);
  ctx.clip();

  // Broad, uneven tarnish and cast flow.
  for (let i = 0; i < 32; i += 1) {
    const x = c + (random() * 2 - 1) * radius;
    const y = c + (random() * 2 - 1) * radius;
    const r = radius * (0.06 + random() * 0.3);
    const light = random() > 0.46;
    blob(
      ctx,
      x,
      y,
      r,
      light ? 'rgba(214, 180, 124, 0.10)' : 'rgba(39, 27, 14, 0.13)',
      light ? 0.75 : 0.95,
    );
  }

  // Faint concentric lathe / polishing marks.
  for (let i = 0; i < 48; i += 1) {
    const r = radius * (0.14 + random() * 0.82);
    ctx.strokeStyle = random() > 0.52 ? 'rgba(238, 211, 163, 0.026)' : 'rgba(28, 18, 8, 0.04)';
    ctx.lineWidth = 0.5 + random() * 1.1;
    ctx.beginPath();
    ctx.arc(c, c, r, random() * TAU, random() * TAU + 0.25 + random() * 1.2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPatina(ctx, random, c, radius, strength = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, radius, 0, TAU);
  ctx.clip();

  for (let i = 0; i < 26; i += 1) {
    const angle = random() * TAU;
    const dist = Math.sqrt(random()) * radius * 0.9;
    const x = c + Math.cos(angle) * dist;
    const y = c + Math.sin(angle) * dist;
    const r = radius * (0.025 + random() * 0.11);
    const green = random() > 0.3;
    blob(
      ctx,
      x,
      y,
      r,
      green ? 'rgba(87, 103, 76, 0.16)' : 'rgba(58, 46, 28, 0.14)',
      (0.45 + random() * 0.5) * strength,
    );
  }

  // Green collects in tiny hollows.
  speckle(
    ctx,
    random,
    c,
    c,
    radius * 0.96,
    180,
    ['#4f604c', '#63745c', '#3d4b3c'],
    0.5,
    1.7,
    0.04,
    0.14,
  );
  ctx.restore();
}

function drawPitting(ctx, random, c, radius, mode = 'color') {
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, radius, 0, TAU);
  ctx.clip();
  for (let i = 0; i < 520; i += 1) {
    const angle = random() * TAU;
    const dist = Math.sqrt(random()) * radius * 0.965;
    const x = c + Math.cos(angle) * dist;
    const y = c + Math.sin(angle) * dist;
    const r = 0.35 + Math.pow(random(), 2.2) * 2.2;
    if (mode === 'height') {
      ctx.globalAlpha = 0.13 + random() * 0.3;
      ctx.fillStyle = '#3a3a3a';
    } else if (mode === 'rough') {
      ctx.globalAlpha = 0.1 + random() * 0.28;
      ctx.fillStyle = '#e2e2e2';
    } else {
      ctx.globalAlpha = 0.12 + random() * 0.3;
      ctx.fillStyle = random() > 0.2 ? '#352617' : '#7c6848';
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();

    if (mode === 'color' && random() > 0.45) {
      ctx.globalAlpha = 0.08 + random() * 0.1;
      ctx.fillStyle = '#e6cda1';
      ctx.beginPath();
      ctx.arc(x - r * 0.75, y - r * 0.75, r * 0.65, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawHairlines(ctx, random, c, radius, mode = 'color') {
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, radius, 0, TAU);
  ctx.clip();
  ctx.lineCap = 'round';

  for (let i = 0; i < 46; i += 1) {
    const start = random() * TAU;
    const r = radius * (0.16 + random() * 0.82);
    const span = 0.015 + random() * 0.14;
    if (mode === 'height') {
      ctx.strokeStyle = random() > 0.5 ? 'rgba(220,220,220,.16)' : 'rgba(20,20,20,.22)';
      ctx.lineWidth = 0.5 + random() * 1.1;
    } else if (mode === 'rough') {
      ctx.strokeStyle = random() > 0.5 ? 'rgba(38,38,38,.3)' : 'rgba(235,235,235,.2)';
      ctx.lineWidth = 0.6 + random() * 1.4;
    } else {
      ctx.strokeStyle = random() > 0.55 ? 'rgba(238, 214, 171, 0.075)' : 'rgba(35, 23, 11, 0.16)';
      ctx.lineWidth = 0.5 + random() * 1.2;
    }
    ctx.beginPath();
    ctx.arc(c, c, r, start, start + span);
    ctx.stroke();
  }

  // A few longer radial nicks.
  for (let i = 0; i < 8; i += 1) {
    const angle = random() * TAU;
    const r0 = radius * (0.3 + random() * 0.55);
    const r1 = r0 + radius * (0.03 + random() * 0.16);
    ctx.strokeStyle = mode === 'rough' ? 'rgba(40,40,40,.25)' : 'rgba(30, 20, 10, .14)';
    ctx.lineWidth = 0.5 + random() * 0.7;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(angle) * r0, c + Math.sin(angle) * r0);
    ctx.lineTo(c + Math.cos(angle) * r1, c + Math.sin(angle) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSmudges(ctx, random, c, radius) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, radius * 0.9, 0, TAU);
  ctx.clip();
  for (let i = 0; i < 8; i += 1) {
    const angle = random() * TAU;
    const dist = Math.sqrt(random()) * radius * 0.8;
    const x = c + Math.cos(angle) * dist;
    const y = c + Math.sin(angle) * dist;
    const r = radius * (0.06 + random() * 0.14);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(random() * TAU);
    ctx.scale(1, 0.55 + random() * 0.4);
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    g.addColorStop(0, 'rgba(28,28,28,.28)');
    g.addColorStop(0.65, 'rgba(28,28,28,.1)');
    g.addColorStop(1, 'rgba(28,28,28,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/* ── Raised features ──────────────────────────────────────── */

function drawRimColor(ctx, m, random) {
  const { c, radius, innerRim } = m;
  const gradient = ctx.createLinearGradient(c - radius, c - radius, c + radius, c + radius);
  gradient.addColorStop(0, '#bca177');
  gradient.addColorStop(0.22, '#ab9067');
  gradient.addColorStop(0.5, '#957b53');
  gradient.addColorStop(0.78, '#796343');
  gradient.addColorStop(1, '#8f7854');

  ctx.save();
  // Occlusion where the field rises into the rim.
  ctx.strokeStyle = 'rgba(14, 9, 4, 0.58)';
  ctx.lineWidth = radius * 0.018;
  ctx.shadowColor = 'rgba(8, 5, 2, 0.8)';
  ctx.shadowBlur = radius * 0.024;
  ctx.beginPath();
  ctx.arc(c, c, innerRim - radius * 0.006, 0, TAU);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, radius, 0, TAU);
  ctx.arc(c, c, innerRim, 0, TAU, true);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Worn nicks and tarnish break the perfect ring.
  ctx.clip();
  for (let i = 0; i < 34; i += 1) {
    const angle = random() * TAU;
    const rr = innerRim + (radius - innerRim) * (0.15 + random() * 0.7);
    const size = radius * (0.004 + random() * 0.022);
    ctx.globalAlpha = 0.12 + random() * 0.28;
    ctx.fillStyle = random() > 0.42 ? 'rgba(255, 234, 190, 0.55)' : 'rgba(39, 25, 12, 0.7)';
    ctx.beginPath();
    ctx.ellipse(c + Math.cos(angle) * rr, c + Math.sin(angle) * rr, size, size * (0.4 + random()), angle, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawHoleCollarColor(ctx, m, random) {
  const { c, collarOuter, collarInner } = m;
  const x = c - collarOuter;
  const y = c - collarOuter;
  const side = collarOuter * 2;

  ctx.save();
  // Occlusion inside the hole and around the collar.
  ctx.strokeStyle = 'rgba(9, 5, 2, 0.7)';
  ctx.lineWidth = (collarOuter - collarInner) * 0.7;
  ctx.shadowColor = 'rgba(0,0,0,.8)';
  ctx.shadowBlur = (collarOuter - collarInner) * 0.6;
  roundRect(ctx, c - collarInner, c - collarInner, collarInner * 2, collarInner * 2, collarInner * 0.16);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, x, y, side, side, collarOuter * 0.16);
  roundRectPath(
    ctx,
    c - collarInner,
    c - collarInner,
    collarInner * 2,
    collarInner * 2,
    collarInner * 0.16,
  );
  const g = ctx.createLinearGradient(x, y, x + side, y + side);
  g.addColorStop(0, '#c9a86f');
  g.addColorStop(0.35, '#a98753');
  g.addColorStop(0.8, '#7d6038');
  g.addColorStop(1, '#9c7d4c');
  ctx.fillStyle = g;
  ctx.fill('evenodd');
  ctx.restore();

  // Dark cut edge just inside the hole.
  ctx.save();
  ctx.strokeStyle = 'rgba(8, 4, 2, 0.72)';
  ctx.lineWidth = Math.max(2, collarInner * 0.05);
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 4;
  roundRect(ctx, c - collarInner * 0.985, c - collarInner * 0.985, collarInner * 1.97, collarInner * 1.97, collarInner * 0.14);
  ctx.stroke();
  ctx.restore();
}

function drawGlyphColor(ctx, char, x, y, size, flush = false) {
  setGlyphFont(ctx, size, 700);
  ctx.save();
  // Occlusion cast into the recessed field.
  ctx.globalAlpha = flush ? 0.18 : 0.62;
  ctx.fillStyle = '#24170b';
  ctx.shadowColor = 'rgba(20, 11, 4, 0.9)';
  ctx.shadowBlur = size * 0.05;
  ctx.fillText(char, x + size * 0.012, y + size * 0.016);
  ctx.restore();

  const g = ctx.createLinearGradient(x - size * 0.4, y - size * 0.4, x + size * 0.4, y + size * 0.5);
  g.addColorStop(0, '#cbb287');
  g.addColorStop(0.42, '#b29669');
  g.addColorStop(0.82, '#907750');
  g.addColorStop(1, '#766043');

  ctx.save();
  ctx.globalAlpha = flush ? 0.3 : 1;
  ctx.fillStyle = g;
  ctx.fillText(char, x, y);
  ctx.restore();

  // A hairline of polished metal along the upper-left arris.
  ctx.save();
  ctx.globalAlpha = flush ? 0.1 : 0.32;
  ctx.fillStyle = '#ffeac0';
  ctx.fillText(char, x - size * 0.008, y - size * 0.01);
  ctx.restore();

  // Grime settling into the lower right of the relief.
  ctx.save();
  ctx.globalAlpha = flush ? 0.12 : 0.22;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#826b49';
  ctx.fillText(char, x + size * 0.004, y + size * 0.01);
  ctx.restore();
}

function drawBackGlyphColor(ctx, c, scale, random) {
  ctx.save();
  ctx.translate(c, c);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const paint = (width, color, alpha, dx = 0, dy = 0) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.translate(dx, dy);

    // Left mint mark.
    ctx.save();
    ctx.translate(-265 * scale, 0);
    ctx.beginPath();
    ctx.moveTo(0, -190 * scale);
    ctx.bezierCurveTo(-66 * scale, -158 * scale, -66 * scale, -58 * scale, 16 * scale, -34 * scale);
    ctx.bezierCurveTo(67 * scale, -17 * scale, 54 * scale, 55 * scale, -6 * scale, 76 * scale);
    ctx.lineTo(-6 * scale, 186 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4 * scale, -92 * scale);
    ctx.bezierCurveTo(72 * scale, -78 * scale, 66 * scale, 20 * scale, 4 * scale, 34 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-47 * scale, 121 * scale, 10 * scale, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Right mint mark.
    ctx.save();
    ctx.translate(265 * scale, 0);
    ctx.beginPath();
    ctx.moveTo(0, -186 * scale);
    ctx.lineTo(0, 188 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -130 * scale);
    ctx.bezierCurveTo(80 * scale, -112 * scale, 80 * scale, -22 * scale, 2 * scale, -4 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2 * scale, 24 * scale);
    ctx.bezierCurveTo(74 * scale, 45 * scale, 67 * scale, 120 * scale, 0 * scale, 136 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(48 * scale, -156 * scale, 9 * scale, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  };

  const baseWidth = 23 * scale;
  paint(baseWidth * 1.35, '#2c1d0e', 0.5, 4 * scale, 5 * scale);
  paint(baseWidth, '#b49a70', 1);
  paint(baseWidth * 0.42, '#d8c399', 0.28, -2 * scale, -3 * scale);

  // Mint rosettes.
  ctx.fillStyle = 'rgba(188, 154, 98, 0.65)';
  for (const dy of [-338, 338]) {
    ctx.save();
    ctx.translate(0, dy * scale);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(TAU / 4);
      ctx.beginPath();
      ctx.ellipse(0, -15 * scale, 5 * scale, 12 * scale, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

/* ── Height / normal ──────────────────────────────────────── */

function drawRimHeight(ctx, m) {
  const { c, radius, innerRim } = m;
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, radius, 0, TAU);
  ctx.arc(c, c, innerRim, 0, TAU, true);
  ctx.fillStyle = '#f4f4f4';
  ctx.fill();
  ctx.restore();
}

function drawCollarHeight(ctx, m) {
  const { c, collarOuter, collarInner } = m;
  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, c - collarOuter, c - collarOuter, collarOuter * 2, collarOuter * 2, collarOuter * 0.16);
  roundRectPath(ctx, c - collarInner, c - collarInner, collarInner * 2, collarInner * 2, collarInner * 0.16);
  ctx.fillStyle = '#f2f2f2';
  ctx.fill('evenodd');
  ctx.restore();
}

function drawGlyphHeight(ctx, char, x, y, size) {
  setGlyphFont(ctx, size, 700);
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255,255,255,.85)';
  ctx.shadowBlur = Math.max(1.5, size * 0.014);
  ctx.fillText(char, x, y);
  ctx.restore();
}

function drawBackGlyphHeight(ctx, c, scale) {
  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = '#f5f5f5';
  ctx.fillStyle = '#f5f5f5';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 23 * scale;
  ctx.shadowColor = 'rgba(255,255,255,.8)';
  ctx.shadowBlur = 4;

  ctx.save();
  ctx.translate(-265 * scale, 0);
  ctx.beginPath();
  ctx.moveTo(0, -190 * scale);
  ctx.bezierCurveTo(-66 * scale, -158 * scale, -66 * scale, -58 * scale, 16 * scale, -34 * scale);
  ctx.bezierCurveTo(67 * scale, -17 * scale, 54 * scale, 55 * scale, -6 * scale, 76 * scale);
  ctx.lineTo(-6 * scale, 186 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4 * scale, -92 * scale);
  ctx.bezierCurveTo(72 * scale, -78 * scale, 66 * scale, 20 * scale, 4 * scale, 34 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-47 * scale, 121 * scale, 10 * scale, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(265 * scale, 0);
  ctx.beginPath();
  ctx.moveTo(0, -186 * scale);
  ctx.lineTo(0, 188 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -130 * scale);
  ctx.bezierCurveTo(80 * scale, -112 * scale, 80 * scale, -22 * scale, 2 * scale, -4 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2 * scale, 24 * scale);
  ctx.bezierCurveTo(74 * scale, 45 * scale, 67 * scale, 120 * scale, 0 * scale, 136 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(48 * scale, -156 * scale, 9 * scale, 0, TAU);
  ctx.fill();
  ctx.restore();

  for (const dy of [-338, 338]) {
    ctx.save();
    ctx.translate(0, dy * scale);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(TAU / 4);
      ctx.beginPath();
      ctx.ellipse(0, -15 * scale, 5 * scale, 12 * scale, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

function makeCoinHeight(size, variant) {
  const { canvas, ctx } = canvas2d(size);
  const m = coinMetrics(size);
  const random = mulberry32(variant === 'front' ? 1539 : 9271);

  ctx.fillStyle = '#767676';
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(m.c, m.c, m.radius, 0, TAU);
  ctx.clip();

  // Uneven cast plane.
  for (let i = 0; i < 26; i += 1) {
    const x = m.c + (random() * 2 - 1) * m.radius;
    const y = m.c + (random() * 2 - 1) * m.radius;
    const r = m.radius * (0.04 + random() * 0.18);
    blob(ctx, x, y, r, random() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)');
  }

  speckle(ctx, random, m.c, m.c, m.radius * 0.97, 900, ['#8a8a8a', '#666666', '#9a9a9a'], 0.6, 2.2, 0.04, 0.15);
  drawPitting(ctx, random, m.c, m.radius, 'height');
  drawHairlines(ctx, random, m.c, m.radius, 'height');

  drawRimHeight(ctx, m);
  drawCollarHeight(ctx, m);

  if (variant === 'front') {
    const layout = glyphPlaces(size);
    for (const [char, x, y] of layout.places) drawGlyphHeight(ctx, char, x, y, layout.charSize);
  } else {
    drawBackGlyphHeight(ctx, m.c, size / 1024);
  }

  // Outer edge is slightly rounded by the geometry; texture stays level.
  ctx.restore();
  return canvas;
}

function makeNormalMap(heightCanvas, strength = 2.25) {
  const size = heightCanvas.width;
  const source = heightCanvas.getContext('2d').getImageData(0, 0, size, size).data;
  const { canvas, ctx } = canvas2d(size);
  const image = ctx.createImageData(size, size);
  const out = image.data;

  const h = (x, y) => {
    const px = x < 0 ? 0 : x >= size ? size - 1 : x;
    const py = y < 0 ? 0 : y >= size ? size - 1 : y;
    return source[(py * size + px) * 4] / 255;
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      let nx = -dx;
      let ny = dy;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * size + x) * 4;
      out[i] = (nx * 0.5 + 0.5) * 255;
      out[i + 1] = (ny * 0.5 + 0.5) * 255;
      out[i + 2] = (nz * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas;
}

/* ── Roughness / metalness / AO ───────────────────────────── */

function makeCoinRoughness(size, variant) {
  const { canvas, ctx } = canvas2d(size);
  const m = coinMetrics(size);
  const random = mulberry32(variant === 'front' ? 3381 : 8213);

  ctx.fillStyle = '#8f8f8f';
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(m.c, m.c, m.radius, 0, TAU);
  ctx.clip();

  for (let i = 0; i < 30; i += 1) {
    const x = m.c + (random() * 2 - 1) * m.radius;
    const y = m.c + (random() * 2 - 1) * m.radius;
    const r = m.radius * (0.05 + random() * 0.25);
    blob(ctx, x, y, r, random() > 0.52 ? 'rgba(230,230,230,.18)' : 'rgba(40,40,40,.16)');
  }

  drawPatina(ctx, random, m.c, m.radius, 1.25);
  drawSmudges(ctx, random, m.c, m.radius);
  drawHairlines(ctx, random, m.c, m.radius, 'rough');
  drawPitting(ctx, random, m.c, m.radius, 'rough');

  // Raised areas are handled and polished; the field is duller.
  ctx.save();
  ctx.beginPath();
  ctx.arc(m.c, m.c, m.radius, 0, TAU);
  ctx.arc(m.c, m.c, m.innerRim, 0, TAU, true);
  ctx.fillStyle = '#4e4e4e';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  roundRectPath(
    ctx,
    m.c - m.collarOuter,
    m.c - m.collarOuter,
    m.collarOuter * 2,
    m.collarOuter * 2,
    m.collarOuter * 0.16,
  );
  roundRectPath(
    ctx,
    m.c - m.collarInner,
    m.c - m.collarInner,
    m.collarInner * 2,
    m.collarInner * 2,
    m.collarInner * 0.16,
  );
  ctx.fillStyle = '#515151';
  ctx.fill('evenodd');
  ctx.restore();

  if (variant === 'front') {
    const layout = glyphPlaces(size);
    setGlyphFont(ctx, layout.charSize, 700);
    ctx.fillStyle = '#585858';
    for (const [char, x, y] of layout.places) ctx.fillText(char, x, y);
  } else {
    ctx.save();
    ctx.translate(m.c, m.c);
    ctx.strokeStyle = '#585858';
    ctx.fillStyle = '#585858';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 23 * (size / 1024);
    ctx.save();
    ctx.translate(-265 * (size / 1024), 0);
    ctx.beginPath();
    ctx.moveTo(0, -190 * (size / 1024));
    ctx.bezierCurveTo(-66 * (size / 1024), -158 * (size / 1024), -66 * (size / 1024), -58 * (size / 1024), 16 * (size / 1024), -34 * (size / 1024));
    ctx.bezierCurveTo(67 * (size / 1024), -17 * (size / 1024), 54 * (size / 1024), 55 * (size / 1024), -6 * (size / 1024), 76 * (size / 1024));
    ctx.lineTo(-6 * (size / 1024), 186 * (size / 1024));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4 * (size / 1024), -92 * (size / 1024));
    ctx.bezierCurveTo(72 * (size / 1024), -78 * (size / 1024), 66 * (size / 1024), 20 * (size / 1024), 4 * (size / 1024), 34 * (size / 1024));
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(265 * (size / 1024), 0);
    ctx.beginPath();
    ctx.moveTo(0, -186 * (size / 1024));
    ctx.lineTo(0, 188 * (size / 1024));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -130 * (size / 1024));
    ctx.bezierCurveTo(80 * (size / 1024), -112 * (size / 1024), 80 * (size / 1024), -22 * (size / 1024), 2 * (size / 1024), -4 * (size / 1024));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2 * (size / 1024), 24 * (size / 1024));
    ctx.bezierCurveTo(74 * (size / 1024), 45 * (size / 1024), 67 * (size / 1024), 120 * (size / 1024), 0 * (size / 1024), 136 * (size / 1024));
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  ctx.restore();
  return canvas;
}

function makeCoinMetalness(size, variant) {
  const { canvas, ctx } = canvas2d(size);
  const m = coinMetrics(size);
  const random = mulberry32(variant === 'front' ? 6512 : 4439);

  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(m.c, m.c, m.radius, 0, TAU);
  ctx.clip();

  for (let i = 0; i < 24; i += 1) {
    const x = m.c + (random() * 2 - 1) * m.radius;
    const y = m.c + (random() * 2 - 1) * m.radius;
    const r = m.radius * (0.05 + random() * 0.2);
    blob(ctx, x, y, r, random() > 0.5 ? 'rgba(40,40,40,.24)' : 'rgba(255,255,255,.1)');
  }

  // Patina is largely dielectric.
  for (let i = 0; i < 26; i += 1) {
    const angle = random() * TAU;
    const dist = Math.sqrt(random()) * m.radius * 0.9;
    const x = m.c + Math.cos(angle) * dist;
    const y = m.c + Math.sin(angle) * dist;
    const r = m.radius * (0.025 + random() * 0.1);
    blob(ctx, x, y, r, 'rgba(90,90,90,.5)', 0.55);
  }

  speckle(ctx, random, m.c, m.c, m.radius * 0.96, 500, ['#d8d8d8', '#bababa', '#ffffff'], 0.5, 1.8, 0.04, 0.12);
  ctx.restore();
  return canvas;
}

function makeCoinAO(size, variant) {
  const { canvas, ctx } = canvas2d(size);
  const m = coinMetrics(size);
  const random = mulberry32(variant === 'front' ? 7199 : 5127);

  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(m.c, m.c, m.radius, 0, TAU);
  ctx.clip();

  // Field-to-rim crease.
  const crease = ctx.createRadialGradient(
    m.c,
    m.c,
    m.innerRim * 0.82,
    m.c,
    m.c,
    m.radius * 1.01,
  );
  crease.addColorStop(0, 'rgba(0,0,0,0)');
  crease.addColorStop(0.82, 'rgba(0,0,0,.06)');
  crease.addColorStop(0.93, 'rgba(0,0,0,.5)');
  crease.addColorStop(1, 'rgba(0,0,0,.72)');
  ctx.fillStyle = crease;
  ctx.fillRect(0, 0, size, size);

  // Hole collar shadow.
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,.55)';
  ctx.lineWidth = (m.collarOuter - m.collarInner) * 1.1;
  ctx.shadowColor = 'rgba(0,0,0,.7)';
  ctx.shadowBlur = (m.collarOuter - m.collarInner) * 0.8;
  roundRect(ctx, m.c - m.collarInner, m.c - m.collarInner, m.collarInner * 2, m.collarInner * 2, m.collarInner * 0.15);
  ctx.stroke();
  ctx.restore();

  if (variant === 'front') {
    const layout = glyphPlaces(size);
    setGlyphFont(ctx, layout.charSize, 700);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#000';
    ctx.shadowColor = 'rgba(0,0,0,.75)';
    ctx.shadowBlur = layout.charSize * 0.07;
    for (const [char, x, y] of layout.places) ctx.fillText(char, x + layout.charSize * 0.012, y + layout.charSize * 0.018);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#f6f6f6';
    for (const [char, x, y] of layout.places) ctx.fillText(char, x, y);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(m.c, m.c);
    ctx.scale(size / 1024, size / 1024);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#000';
    ctx.fillStyle = '#000';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 40;
    ctx.shadowColor = 'rgba(0,0,0,.7)';
    ctx.shadowBlur = 10;
    ctx.save();
    ctx.translate(-265, 0);
    ctx.beginPath();
    ctx.moveTo(0, -190);
    ctx.bezierCurveTo(-66, -158, -66, -58, 16, -34);
    ctx.bezierCurveTo(67, -17, 54, 55, -6, 76);
    ctx.lineTo(-6, 186);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -92);
    ctx.bezierCurveTo(72, -78, 66, 20, 4, 34);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(265, 0);
    ctx.beginPath();
    ctx.moveTo(0, -186);
    ctx.lineTo(0, 188);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -130);
    ctx.bezierCurveTo(80, -112, 80, -22, 2, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 24);
    ctx.bezierCurveTo(74, 45, 67, 120, 0, 136);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    ctx.save();
    ctx.translate(m.c, m.c);
    ctx.scale(size / 1024, size / 1024);
    ctx.strokeStyle = '#f6f6f6';
    ctx.fillStyle = '#f6f6f6';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 23;
    ctx.save();
    ctx.translate(-265, 0);
    ctx.beginPath();
    ctx.moveTo(0, -190);
    ctx.bezierCurveTo(-66, -158, -66, -58, 16, -34);
    ctx.bezierCurveTo(67, -17, 54, 55, -6, 76);
    ctx.lineTo(-6, 186);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -92);
    ctx.bezierCurveTo(72, -78, 66, 20, 4, 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-47, 121, 10, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(265, 0);
    ctx.beginPath();
    ctx.moveTo(0, -186);
    ctx.lineTo(0, 188);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -130);
    ctx.bezierCurveTo(80, -112, 80, -22, 2, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 24);
    ctx.bezierCurveTo(74, 45, 67, 120, 0, 136);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(48, -156, 9, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // Micro pits occlude a little.
  speckle(ctx, random, m.c, m.c, m.radius * 0.94, 240, ['#808080', '#606060'], 0.4, 1.4, 0.05, 0.16);

  ctx.restore();
  return canvas;
}

/* ── Color maps ───────────────────────────────────────────── */

function makeCoinColor(size, variant) {
  const { canvas, ctx } = canvas2d(size);
  const m = coinMetrics(size);
  const random = mulberry32(variant === 'front' ? 4919 : 10427);

  drawMetalField(ctx, m.c, m.radius, random);
  drawPatina(ctx, random, m.c, m.radius, 0.9);
  drawHairlines(ctx, random, m.c, m.radius, 'color');
  drawPitting(ctx, random, m.c, m.radius, 'color');

  drawRimColor(ctx, m, random);
  drawHoleCollarColor(ctx, m, random);

  if (variant === 'front') {
    const layout = glyphPlaces(size);
    for (const [char, x, y] of layout.places) drawGlyphColor(ctx, char, x, y, layout.charSize);
  } else {
    drawBackGlyphColor(ctx, m.c, size / 1024, random);
    ctx.save();
    ctx.globalAlpha = 0.22;
    speckle(ctx, mulberry32(772), m.c - size * 0.24, m.c, size * 0.17, 140, ['#5d7362', '#465a4c', '#7a8570'], 0.6, 2, 0.05, 0.15);
    speckle(ctx, mulberry32(922), m.c + size * 0.25, m.c, size * 0.15, 120, ['#5d7362', '#465a4c', '#7a8570'], 0.6, 2, 0.05, 0.15);
    ctx.restore();
  }

  // A little grime against the outer edge and inside the square.
  ctx.save();
  ctx.beginPath();
  ctx.arc(m.c, m.c, m.radius, 0, TAU);
  ctx.clip();
  const edge = ctx.createRadialGradient(m.c, m.c, m.radius * 0.5, m.c, m.c, m.radius);
  edge.addColorStop(0, 'rgba(12,8,4,0)');
  edge.addColorStop(0.82, 'rgba(12,8,4,.05)');
  edge.addColorStop(1, 'rgba(12,8,4,.4)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.28;
  speckle(ctx, random, m.c, m.c, m.radius, 300, ['#e0c18a', '#3b2916', '#8c7452'], 0.5, 1.7, 0.02, 0.08);
  ctx.restore();

  return canvas;
}

function makeTexture(canvas, colorSpace = THREE.NoColorSpace, anisotropy = 16) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(1, 1);
  texture.offset.set(0, 0);
  texture.anisotropy = anisotropy;
  return texture;
}

export function makeCoinTextures() {
  const size = 1024;
  const roughSize = 512;
  const aoSize = 512;

  const frontHeight = makeCoinHeight(size, 'front');
  const backHeight = makeCoinHeight(size, 'back');

  return {
    front: makeTexture(makeCoinColor(size, 'front'), THREE.SRGBColorSpace),
    back: makeTexture(makeCoinColor(size, 'back'), THREE.SRGBColorSpace),
    normalFront: makeTexture(makeNormalMap(frontHeight, 2.8)),
    normalBack: makeTexture(makeNormalMap(backHeight, 2.8)),
    roughFront: makeTexture(makeCoinRoughness(roughSize, 'front')),
    roughBack: makeTexture(makeCoinRoughness(roughSize, 'back')),
    metalFront: makeTexture(makeCoinMetalness(roughSize, 'front')),
    metalBack: makeTexture(makeCoinMetalness(roughSize, 'back')),
    aoFront: makeTexture(makeCoinAO(aoSize, 'front')),
    aoBack: makeTexture(makeCoinAO(aoSize, 'back')),
  };
}

/* ── Table ────────────────────────────────────────────────── */

export function makeTableTexture(size = 1536) {
  const { canvas, ctx } = canvas2d(size);
  const c = size / 2;
  const random = mulberry32(20260219);

  const base = ctx.createRadialGradient(c * 0.94, c * 0.8, size * 0.02, c, c, size * 0.72);
  base.addColorStop(0, '#1b130c');
  base.addColorStop(0.36, '#140e09');
  base.addColorStop(0.72, '#0d0906');
  base.addColorStop(1, '#070504');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Walnut grain: fine concentric growth rings with irregular centers.
  for (let i = 0; i < 170; i += 1) {
    const r = size * (0.015 + i * 0.0028) + random() * size * 0.012;
    const wobbleX = Math.sin(i * 0.7) * size * 0.006;
    const wobbleY = Math.cos(i * 0.55) * size * 0.004;
    const alpha = 0.018 + random() * 0.035;
    ctx.strokeStyle = random() > 0.35 ? `rgba(190, 145, 88, ${alpha})` : `rgba(0, 0, 0, ${alpha * 1.8})`;
    ctx.lineWidth = 0.5 + random() * 2.2;
    ctx.beginPath();
    ctx.ellipse(c + wobbleX, c + wobbleY, r * 1.04, r * 0.88, i * 0.006, 0, TAU);
    ctx.stroke();
  }

  // Pores and mineral streaks.
  for (let i = 0; i < 2200; i += 1) {
    const angle = random() * TAU;
    const dist = Math.sqrt(random()) * size * 0.7;
    const x = c + Math.cos(angle) * dist;
    const y = c + Math.sin(angle) * dist;
    ctx.globalAlpha = 0.015 + random() * 0.045;
    ctx.fillStyle = random() > 0.45 ? '#c6a065' : '#000';
    ctx.fillRect(x, y, 0.6 + random() * 2.4, 0.5 + random() * 1.2);
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 36; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const angle = random() * TAU;
    const len = size * (0.02 + random() * 0.2);
    ctx.strokeStyle = random() > 0.5 ? 'rgba(229, 193, 132, .018)' : 'rgba(0, 0, 0, .16)';
    ctx.lineWidth = 0.5 + random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(angle) * len * 0.5,
      y + Math.sin(angle) * len * 0.5 + size * 0.004,
      x + Math.cos(angle) * len,
      y + Math.sin(angle) * len,
    );
    ctx.stroke();
  }

  // Dust specks catching the key light.
  speckle(ctx, random, c, c, size * 0.47, 500, ['#d8bf96', '#a88d68', '#6b563c'], 0.4, 1.1, 0.02, 0.07);

  const vignette = ctx.createRadialGradient(c, c, size * 0.22, c, c, size * 0.72);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.68, 'rgba(0,0,0,.2)');
  vignette.addColorStop(1, 'rgba(0,0,0,.72)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 16;
  return texture;
}

export function makeMandalaTexture(size = 2048) {
  const { canvas, ctx } = canvas2d(size);
  const c = size / 2;
  const R = size * 0.478;

  ctx.translate(c, c);
  ctx.strokeStyle = 'rgba(255, 246, 224, .92)';
  ctx.fillStyle = 'rgba(255, 246, 224, .92)';

  const circles = [0.968, 0.936, 0.905, 0.86, 0.56, 0.27];
  circles.forEach((ratio, i) => {
    ctx.globalAlpha = [0.5, 0.32, 0.78, 0.26, 0.38, 0.42][i];
    ctx.lineWidth = i === 2 ? 3.4 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, R * ratio, 0, TAU);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  for (let i = 0; i < 64; i += 1) {
    const angle = (i / 64) * TAU - Math.PI / 2;
    const major = i % 8 === 0;
    const mid = i % 2 === 0;
    const inner = R * (major ? 0.875 : mid ? 0.892 : 0.902);
    const outer = R * (major ? 0.93 : 0.92);
    ctx.save();
    ctx.rotate(angle);
    ctx.globalAlpha = major ? 0.78 : mid ? 0.48 : 0.27;
    ctx.lineWidth = major ? 3.4 : 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -inner);
    ctx.lineTo(0, -outer);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  const trigrams = [
    [1, 1, 1],
    [1, 1, 0],
    [1, 0, 1],
    [1, 0, 0],
    [0, 1, 1],
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, 0],
  ];
  const glyphRadius = R * 0.73;
  trigrams.forEach((trigram, i) => {
    const angle = (i / 8) * TAU - Math.PI / 2;
    ctx.save();
    ctx.rotate(angle + Math.PI / 2);
    ctx.translate(0, -glyphRadius);
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 7;
    const gap = 32;
    const width = 142;
    trigram.forEach((solid, row) => {
      const y = (row - 1) * gap;
      if (solid) {
        ctx.beginPath();
        ctx.moveTo(-width / 2, y);
        ctx.lineTo(width / 2, y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-width / 2, y);
        ctx.lineTo(-width * 0.14, y);
        ctx.moveTo(width * 0.14, y);
        ctx.lineTo(width / 2, y);
        ctx.stroke();
      }
    });
    ctx.restore();
  });
  ctx.globalAlpha = 1;

  for (let i = 0; i < 8; i += 1) {
    ctx.save();
    ctx.rotate((i / 8) * TAU - Math.PI / 2 + Math.PI / 8);
    ctx.globalAlpha = 0.26;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.59);
    ctx.lineTo(0, -R * 0.84);
    ctx.stroke();
    ctx.restore();
  }

  const tr = R * 0.24;
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, tr, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -tr / 2, tr / 2, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, tr / 2, tr / 2, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, tr * 0.5, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, tr * 0.5, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.globalAlpha = 0.34;
  ctx.beginPath();
  ctx.arc(0, -tr / 2, 5, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, tr / 2, 5, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // Wear in the inlay: chip away a few tiny segments.
  const random = mulberry32(4093);
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 90; i += 1) {
    const angle = random() * TAU;
    const radius = R * (0.28 + random() * 0.69);
    const x = c + Math.cos(angle) * radius;
    const y = c + Math.sin(angle) * radius;
    const w = 1 + random() * 7;
    ctx.globalAlpha = 0.25 + random() * 0.6;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(x, y, w, 0.7 + random() * 1.6, angle, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

/* ── Environment ──────────────────────────────────────────── */

export function makeEnvironmentTexture() {
  const width = 2048;
  const height = 1024;
  const { canvas, ctx } = canvas2d(width, height);
  const rand = mulberry32(7781);

  ctx.fillStyle = '#050403';
  ctx.fillRect(0, 0, width, height);

  const glow = (x, y, rx, ry, color, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  // Broad warm ambience, kept dim so the highlights stay defined.
  glow(width * 0.235, height * 0.24, width * 0.34, height * 0.4, 'rgba(255, 241, 219, .55)', 0.4);

  // A defined studio softbox: this is what the bronze mirrors.
  ctx.save();
  ctx.filter = 'blur(26px)';
  ctx.fillStyle = 'rgba(255, 250, 240, .96)';
  roundRect(ctx, width * 0.14, height * 0.1, width * 0.18, height * 0.26, width * 0.02);
  ctx.fill();
  ctx.restore();
  glow(width * 0.23, height * 0.22, width * 0.1, height * 0.12, 'rgba(255, 252, 244, 1)', 0.85);

  // Narrow overhead strips: crisp white reflections in the bronze.
  const strip = ctx.createLinearGradient(width * 0.575, 0, width * 0.625, 0);
  strip.addColorStop(0, 'rgba(255, 252, 243, 0)');
  strip.addColorStop(0.42, 'rgba(255, 252, 243, .88)');
  strip.addColorStop(0.58, 'rgba(255, 250, 238, .95)');
  strip.addColorStop(1, 'rgba(255, 252, 243, 0)');
  ctx.fillStyle = strip;
  ctx.fillRect(width * 0.545, height * 0.06, width * 0.11, height * 0.5);

  ctx.save();
  ctx.filter = 'blur(18px)';
  ctx.fillStyle = 'rgba(226, 241, 250, .6)';
  roundRect(ctx, width * 0.68, height * 0.2, width * 0.012, height * 0.28, width * 0.006);
  ctx.fill();
  ctx.restore();

  // A cooler edge light on the right.
  glow(width * 0.82, height * 0.36, width * 0.18, height * 0.26, 'rgba(156, 194, 214, .42)', 0.34);

  // Warm bounce from the table into the lower hemisphere.
  glow(width * 0.34, height * 0.78, width * 0.3, height * 0.18, 'rgba(168, 98, 48, .7)', 0.16);
  glow(width * 0.66, height * 0.84, width * 0.26, height * 0.16, 'rgba(118, 72, 36, .7)', 0.12);

  // Tiny practical lights far in the dark.
  for (let i = 0; i < 7; i += 1) {
    const x = width * (0.08 + rand() * 0.84);
    const y = height * (0.08 + rand() * 0.4);
    glow(x, y, width * 0.004, height * 0.007, 'rgba(255, 231, 191, .95)', 0.6);
  }

  // Horizon into darkness.
  const horizon = ctx.createLinearGradient(0, height * 0.54, 0, height);
  horizon.addColorStop(0, 'rgba(0,0,0,0)');
  horizon.addColorStop(0.66, 'rgba(11, 7, 4, .82)');
  horizon.addColorStop(1, 'rgba(2, 1, 1, .99)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 0, width, height);

  // Very fine grain keeps reflections from looking digitally clean.
  for (let i = 0; i < 2000; i += 1) {
    ctx.globalAlpha = rand() * 0.035;
    ctx.fillStyle = rand() > 0.5 ? '#ffe5b8' : '#000';
    ctx.fillRect(rand() * width, rand() * height, 1.2, 1.2);
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ── Atmosphere helpers ───────────────────────────────────── */

export function makeSoftTexture(size = 256) {
  const { canvas, ctx } = canvas2d(size);
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.24, 'rgba(255,255,255,.72)');
  g.addColorStop(0.6, 'rgba(255,255,255,.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export function makeContactTexture(size = 256) {
  const { canvas, ctx } = canvas2d(size);
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(0,0,0,.9)');
  g.addColorStop(0.34, 'rgba(0,0,0,.6)');
  g.addColorStop(0.7, 'rgba(0,0,0,.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export function makeSmokeTexture(size = 256) {
  const { canvas, ctx } = canvas2d(size);
  const c = size / 2;
  const rand = mulberry32(9917);
  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 30; i += 1) {
    const x = c + (rand() * 2 - 1) * size * 0.18;
    const y = c + (rand() * 2 - 1) * size * 0.2;
    const r = size * (0.08 + rand() * 0.24);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${0.012 + rand() * 0.028})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export function makeRingTexture(size = 256) {
  const { canvas, ctx } = canvas2d(size);
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(c, c, size * 0.32, c, c, size * 0.49);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(255,255,255,.1)');
  g.addColorStop(0.78, 'rgba(255,255,255,.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}
