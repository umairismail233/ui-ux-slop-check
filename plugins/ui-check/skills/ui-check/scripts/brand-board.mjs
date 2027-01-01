#!/usr/bin/env node
// Draws one sample picture for a user who has no brand yet: their page as it is today, and three directions on their own words.
// The ideas come from you (references/brand.md); this script draws them, and refuses what would mislead or could not be read.
//
//   node brand-board.mjs brief.json [--out <folder>]
//     { "page": "index.html" or its address, "name": "...", "headline": "...", "button": "...",
//       "directions": [ three times {
//          "title": "The lit window", "why": "one sentence: what it says about this business",
//          "ground": "#161310", "ink": "#fff6e0", "brand": "#ffcf33", "on": "#17181c", "second": "#6d6252",
//          "font": "Bricolage Grotesque",
//          "mark": "<svg viewBox='0 0 64 64'>…</svg>",
//          "unit": "<svg viewBox='0 0 200 140'>…{word}…</svg>", "empty": "<svg viewBox='0 0 200 140'>…</svg>",
//          "words": ["Maya", "Tom", "Priya"],
//          "post": "the short line for a post" } ],
//       "pick": "A", "because": "one reason about their customers" }     what you would take; goes into the message to the user
//     In the drawings: var(--ground) var(--ink) var(--brand) var(--on) var(--second).
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { borrowed } from './brand.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const at = args.indexOf('--out');
const out = at < 0 ? mkdtempSync(join(tmpdir(), 'brand-board-')) : resolve(args.splice(at, 2)[1]);
const stop = (lines) => {
  console.error(`RESULT: FAIL\n${lines.map((l) => `  ${l}`).join('\n')}`);
  process.exit(1);
};
if (args.length !== 1) stop(['Usage: node brand-board.mjs brief.json [--out <folder>]']);
const brief = JSON.parse(readFileSync(args[0], 'utf8'));
mkdirSync(out, { recursive: true });

const FONTS = { 'Bricolage Grotesque': ['bricolage-grotesque', 700, -0.03], Fraunces: ['fraunces', 560, -0.02], 'Schibsted Grotesk': ['schibsted-grotesk', 700, -0.03], Gabarito: ['gabarito', 700, -0.015], 'Funnel Display': ['funnel-display', 700, -0.03], Figtree: ['figtree', 700, -0.02] };
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

/** A plain name for a colour, for people who read the message before they see the picture. */
const colour = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const l = (max + min) / 510;
  if (max - min < (l > 0.8 ? 14 : 24) || max < 40) return l < 0.2 ? 'black' : l > 0.88 ? 'white' : 'grey';
  const h = (60 * (max === r ? (g - b) / (max - min) : max === g ? 2 + (b - r) / (max - min) : 4 + (r - g) / (max - min)) + 360) % 360;
  if ((h < 15 || h >= 320) && l > 0.7) return 'pink';
  const name = [[15, 'red'], [40, 'orange'], [68, 'yellow'], [165, 'green'], [195, 'turquoise'], [255, 'blue'], [290, 'purple'], [345, 'pink'], [361, 'red']].find(([end]) => h < end)[1];
  if (l < 0.3) return name === 'orange' || name === 'yellow' ? 'brown' : `dark ${name === 'pink' ? 'red' : name}`;
  return l > 0.8 ? `light ${name}` : name;
};

// What must be true before anything is drawn
const wrong = [];
const list = brief.directions ?? [];
if (brief.pick && !(['A', 'B', 'C'].includes(brief.pick) && brief.because)) wrong.push('"pick" has to be A, B or C, with "because": one reason about the customers.');
if (list.length !== 3) wrong.push('Give three directions: one is an order, five are a burden.');
for (const k of ['name', 'headline', 'button']) if (!brief[k]) wrong.push(`"${k}" is missing. Take it from the page, word for word.`);
for (const [i, d] of list.entries()) {
  const who = `direction ${'ABC'[i]}`;
  for (const k of ['title', 'why', 'ground', 'ink', 'brand', 'on', 'second', 'font', 'mark', 'unit', 'empty', 'post']) if (!d[k]) wrong.push(`${who}: "${k}" is missing.`);
  for (const k of ['ground', 'ink', 'brand', 'on', 'second']) if (d[k] && !/^#[0-9a-f]{6}$/i.test(d[k])) wrong.push(`${who}: "${k}" has to look like #1a2b3c.`);
  if (!FONTS[d.font]) wrong.push(`${who}: the font has to be one of ${Object.keys(FONTS).join(', ')}.`);
  for (const k of ['mark', 'unit', 'empty']) if (/<(script|image|foreignObject)|\bon\w+=|href=|url\((?!#)/i.test(d[k] ?? '')) wrong.push(`${who}: "${k}" may hold only shapes and text.`);
  const worn = borrowed(d.ground?.toLowerCase(), [d.brand?.toLowerCase()], d.font);
  if (worn) wrong.push(`${who}: this is the look "${worn}" of our starter base (its ground, or two of its three: ground, button, headline font). Many pages have it. Choose colours that come from the idea.`);
  // "Leo has no seat", and Leo stands under a taken seat.
  const without = [brief.headline, d.post].find((s) => /\b(no|not|without|nobody|missing|still|waits?|waited)\b/i.test(s ?? '') && (d.words ?? []).some((w) => w.length > 2 && new RegExp(`(?<![\\p{L}\\d])${w.replace(/[^\p{L}\d ]/gu, '.')}(?![\\p{L}\\d])`, 'iu').test(s)));
  if (without) wrong.push(`${who}: one of "words" stands under a filled drawing, and "${without}" says that it has none. Take other words.`);
  if (wrong.length) continue;
  for (const [a, b, say] of [['ink', 'ground', 'the words on the ground'], ['on', 'brand', 'the words on the button']]) {
    const c = contrast(d[a], d[b]);
    if (c < 4.5) wrong.push(`${who}: ${say} cannot be read (${c.toFixed(1)}, it needs 4.5). Change ${a} or ${b}.`);
  }
}
if (!wrong.length) {
  if (new Set(list.map((d) => d.font)).size < 3) wrong.push('Two directions have the same font. They have to differ in more than colour.');
  if (new Set(list.map((d) => d.unit.replace(/\s/g, ''))).size < 3) wrong.push('Two directions have the same shape. A brand is not a colour change.');
  if (new Set(list.map((d) => d.ground.toLowerCase())).size < 3) wrong.push('Two directions have the same ground.');
}
if (wrong.length) stop(wrong);

/** Runs measure.mjs and gives back its JSON. */
const measure = (...options) => {
  const { stdout, stderr } = spawnSync(process.execPath, [join(HERE, 'measure.mjs'), '--json', '--out', out, ...options], { encoding: 'utf8', maxBuffer: 5e7, timeout: 100_000 });
  try {
    return JSON.parse(stdout);
  } catch {
    return stop([`measuring failed: ${stderr || stdout}`.slice(0, 400)]);
  }
};
const [today] = measure('--brand', brief.page);
if (today.error) stop([`the page could not be opened: ${today.error}`]);
if (today.brand.answer === 'YES') stop(['This page has a brand already. Keep it; do not show new ones unless the user asks for a new brand.']);
if (today.signs.mark && new Set(list.map((d) => d.mark.replace(/\s/g, ''))).size > 1) stop(['The page has a logo. It stays: put that same drawing in "mark" of all three directions, and let the rest differ.']);
const same = (t) => t.toLowerCase().replace(/\s+/g, ' ').trim();
const whole = same(`${today.signs.title} ${today.signs.text}`);
for (const k of ['name', 'headline', 'button']) if (!whole.includes(same(brief[k]))) stop([`"${brief[k]}" does not stand on the page. Take the ${k} from the page, word for word.`]);

/** How large each drawing really is. A browser measures it: the numbers in a path do not say it. */
function sizes() {
  const file = join(out, 'sizes.html');
  const item = (svg, i, k) => `<div data-k="${i} ${k}" style="width:640px;${['ground', 'ink', 'brand', 'on', 'second'].map((c) => `--${c}:${list[i][c]}`).join(';')}">${svg.replaceAll('{word}', 'Maya')}</div>`;
  writeFileSync(file, `<!doctype html><html lang="en"><meta charset="utf-8"><title>sizes</title><style>svg{display:block;width:640px;height:auto;overflow:visible}</style><body style="font-family:Arial">${list.map((d, i) => ['mark', 'unit', 'empty'].map((k) => item(d[k], i, k)).join('')).join('')}<pre></pre><script>
const seen = (e) => { const s = getComputedStyle(e); return e.getBBox && !e.closest('defs,clipPath,mask,symbol') && (s.fill !== 'none' || s.stroke !== 'none'); };
document.querySelector('pre').textContent = JSON.stringify([...document.querySelectorAll('[data-k]')].map((box) => {
  const svg = box.querySelector('svg'); const o = svg.getBoundingClientRect(); const v = svg.viewBox.baseVal; const f = v.width / o.width;
  const at = (e) => { const b = e.getBoundingClientRect(); return [(b.left - o.left) * f + v.x, (b.top - o.top) * f + v.y, (b.right - o.left) * f + v.x, (b.bottom - o.top) * f + v.y]; };
  const shapes = [...svg.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line')].filter(seen).map(at);
  const texts = [...svg.querySelectorAll('text')].map(at).map(([l, t, r, b]) => [l, t + (b - t) * 0.22, r, b - (b - t) * 0.2]);
  return { k: box.dataset.k, view: [v.x, v.y, v.width, v.height], shapes, texts };
}));
</script></body></html>`);
  const [{ signs }] = measure('--brand', '--shots', '0', file);
  rmSync(file, { force: true });
  return Object.fromEntries(JSON.parse(signs.text.trim().slice(signs.text.trim().indexOf('[{'))).map((s) => [s.k, s]));
}
const around = (boxes) => [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
const drawnAs = sizes();
for (const [i, d] of list.entries()) {
  const who = `direction ${'ABC'[i]}`;
  const [mark, unit, empty] = ['mark', 'unit', 'empty'].map((k) => drawnAs[`${i} ${k}`]);
  // A mark that fills half of its box comes out half as large in the header. Cut the empty rim away.
  const all = [...mark.shapes, ...mark.texts];
  if (all.length) {
    const [l, t, r, b] = around(all);
    const side = Math.max(r - l, b - t) * 1.06;
    if (Math.max(r - l, b - t) < mark.view[2] * 0.85 || Math.abs((l + r) / 2 - mark.view[0] - mark.view[2] / 2) > mark.view[2] * 0.04)
      d.mark = d.mark.replace(/viewBox=(['"]).*?\1/, `viewBox='${[(l + r - side) / 2, (t + b - side) / 2, side, side].map((n) => +n.toFixed(2)).join(' ')}'`);
  }
  // On the page both drawings stand in the middle of their box, at the same height, with room around them.
  if (unit.shapes.length) {
    // A word below the drawing would push it up, and the heading under it says the word anyway.
    d.bare = unit.texts.some((x) => !unit.shapes.some((s) => x[0] >= s[0] && x[2] <= s[2] && x[1] >= s[1] && x[3] <= s[3]));
    const [l, t, r, b] = around(unit.shapes);
    const grow = Math.max(1, (r - l) / (unit.view[2] * 0.8), (b - t) / (unit.view[3] * 0.76));
    const [w, h] = [unit.view[2] * grow, unit.view[3] * grow];
    d.middle = [(l + r - w) / 2, (t + b - h) / 2, w, h].map((n) => +n.toFixed(2)).join(' ');
  }
  if (unit.shapes.length && empty.shapes.length) {
    const [u, e] = [unit, empty].map((x) => around(x.shapes)).map(([l, t, r, b]) => [r - l, b - t]);
    if (u.some((n, j) => Math.abs(n - e[j]) > n * 0.2)) wrong.push(`${who}: "empty" is another shape than "unit" (${e.map(Math.round).join(' x ')} and ${u.map(Math.round).join(' x ')}). Draw every part of "unit" again in "empty", as an outline: nobody sees that something is missing when the shape is another one.`);
  }
  for (const t of unit.texts)
    for (const s of unit.shapes) {
      const inside = t[0] >= s[0] && t[2] <= s[2] && t[1] >= s[1] && t[3] <= s[3];
      const apart = Math.max(s[0] - t[2], t[0] - s[2], s[1] - t[3], t[1] - s[3]);
      if (!inside && apart < 8) { wrong.push(`${who}: the word in "unit" touches the drawing. Move it at least 8 units away, or put it inside a shape.`); break; }
    }
}
if (wrong.length) stop(wrong);

const font = (f) => `data:font/woff2;base64,${readFileSync(join(HERE, `../assets/starter/fonts/${FONTS[f][0]}.woff2`)).toString('base64')}`;
const sentences = (t) => esc(t).split(/(?<=[.?!])\s+/).map((s) => `<span>${s}</span>`).join(' ');
const row = (d, i) => {
  const draw = (svg, word = '') => svg.replaceAll('{word}', esc(word));
  const units = [...(d.words ?? []).slice(0, 3)];
  while (units.length < 3) units.push('');
  const [, weight, tight] = FONTS[d.font];
  return `<section style="--ground:${d.ground};--ink:${d.ink};--brand:${d.brand};--on:${d.on};--second:${d.second};--voice:'${d.font}';--loud:${weight};--tight:${tight}em">
  <header><b>${'ABC'[i]}</b><h2>${esc(d.title)}</h2><p>${esc(d.why)}</p></header>
  <div class="row what"><span>Logo</span><span>First screen</span><span>A post</span><span>Icon, colours</span></div>
  <div class="row">
    <div class="tile logo">${draw(d.mark)}<span>${esc(brief.name)}</span></div>
    <div class="tile site"><div class="bar"><span class="lockup">${draw(d.mark)}${esc(brief.name)}</span></div>
      <h3>${sentences(brief.headline)}</h3><span class="press">${esc(brief.button)}</span>
      <div class="units">${units.map((w) => draw(d.unit, w)).join('')}${draw(d.empty)}</div></div>
    <div class="tile post"><div class="big">${draw(d.empty)}</div><h4>${sentences(d.post)}</h4><span class="lockup">${draw(d.mark)}${esc(brief.name)}</span></div>
    <div class="side"><div class="icon">${draw(d.mark)}</div><div class="share"><i style="flex:6;background:var(--ground)"></i><i style="flex:2;background:var(--ink)"></i><i style="flex:1.4;background:var(--brand)"></i><i style="flex:.6;background:var(--second)"></i></div></div>
  </div></section>`;
};
const picture = readFileSync(today.pictures[0]).toString('base64');
const missing = today.brand.missing;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(brief.name)}: three directions</title><style>
${[...new Set([...list.map((d) => d.font), 'Figtree'])].map((f) => `@font-face{font-family:"${f}";src:url(${font(f)}) format("woff2");font-weight:200 900}`).join('\n')}
*{box-sizing:border-box;margin:0}body{width:1800px;padding:56px;background:#fff;color:#17181c;font:400 24px/1.4 Figtree;display:grid;gap:56px}svg{display:block;overflow:visible}
.now{display:grid;grid-template-columns:560px 1fr;gap:48px;align-items:center}.now img{width:100%;display:block;border-radius:16px;outline:1px solid #d5d9de}.now h1{font-size:56px;line-height:1.05;letter-spacing:-.03em;max-width:18ch;text-wrap:balance}.now p{margin-top:20px;font-size:28px;color:#4d5560;max-width:44ch}
header{display:flex;align-items:baseline;gap:20px;margin-bottom:20px}header b{font-size:44px;line-height:1}h2{font-size:34px;line-height:1.1;letter-spacing:-.02em}header p{color:#4d5560}
.row{display:grid;grid-template-columns:372px 1fr 440px 132px;gap:16px;min-height:440px}h3 span,h4 span{display:inline-block}.tile{background:var(--ground);color:var(--ink);border-radius:20px;overflow:hidden;position:relative}
.row.what{min-height:0;margin-bottom:10px;font-size:20px;color:#4d5560}.end{border-top:1px solid #d5d9de;padding-top:32px;font-size:28px}.end b{font-size:34px;letter-spacing:-.02em}.end p{margin-top:6px;color:#4d5560}
.logo{display:grid;place-content:center;justify-items:center;gap:24px;font:var(--loud) 48px/1 var(--voice);letter-spacing:var(--tight)}.logo svg{width:132px;height:132px}
.lockup{display:inline-flex;align-items:center;gap:10px;font:var(--loud) 24px/1 var(--voice);letter-spacing:var(--tight)}.lockup svg{width:32px;height:32px}
.site{padding:24px 32px 32px;display:grid;justify-items:center;align-content:start;text-align:center}.bar{width:100%;text-align:left}.site h3{font:var(--loud) 46px/1.04 var(--voice);letter-spacing:var(--tight);max-width:19ch;text-wrap:balance;margin:14px 0 20px}
.press{background:var(--brand);color:var(--on);font-weight:700;font-size:19px;padding:13px 24px;border-radius:12px}.units{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;width:100%;margin-top:28px}.units svg{width:100%;height:auto}
.post{padding:32px;display:grid;grid-template-rows:1fr auto auto;gap:18px;justify-items:center;text-align:center}.big{width:240px;align-self:center}.big svg{width:100%;height:auto}.post h4{font:var(--loud) 32px/1.08 var(--voice);letter-spacing:var(--tight);max-width:15ch;text-wrap:balance}
.side{display:grid;grid-template-rows:132px 1fr;gap:16px}.icon{background:var(--ground);border-radius:30px;display:grid;place-content:center}.icon svg{width:84px;height:84px}.share{display:flex;flex-direction:column;border-radius:20px;overflow:hidden;outline:1px solid #d5d9de}
</style><body>
<div class="now"><img alt="The page today" src="data:image/png;base64,${picture}"><div><h1>Today: ${missing.includes('logo') ? 'a page with a name, and no face.' : 'a good start, not yet a brand.'}</h1><p>Missing: ${esc(missing.join(', '))}. Below, three ways it could look. Same name, same words.</p></div></div>
${list.map(row).join('\n')}
<div class="end"><b>Your choice: A, B, C, or keep it as it is.</b><p>Name and words stay the same. Nothing changes until you answer.</p></div>
</body></html>`;
const file = join(out, 'brand-board.html');
writeFileSync(file, html);
const probe = measure('--shots', '0', '--post', '1800x1800', file); // opens it once and finds script errors and fonts that did not load
const bad = (probe[0].findings ?? []).filter((f) => ['files', 'script error', 'broken word', 'cut text', 'contrast'].includes(f.check) && f.level === 'fix');
const high = probe[0].high ?? 0;
const [drawn] = measure('--post', `1800x${high}`, file);
// Each direction ready to put on a page of the starter base. Every colour is written out: in the brief var(--ink) is the ink
// of the direction, on the page it is the ink of the page, and a drawing that is pasted in would take the wrong one.
const mix = (hex, part) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - part) + 255 * part).toString(16).padStart(2, '0')).join('')}`;
const near = { 'Bricolage Grotesque': 'Bricolage near', Fraunces: 'Fraunces near", "Fraunces near 2', 'Schibsted Grotesk': 'Schibsted near', Gabarito: 'Gabarito near', 'Funnel Display': 'Funnel near', Figtree: 'Figtree near' };
for (const [i, d] of list.entries()) {
  const to = join(out, 'ABC'[i]);
  mkdirSync(to, { recursive: true });
  const [, weight, tight] = FONTS[d.font];
  const flat = (svg, word = '') => ['ground', 'ink', 'brand', 'on', 'second'].reduce((s, k) => s.replaceAll(`var(--${k})`, d[k]), svg).replaceAll('var(--voice)', `${d.font}, sans-serif`).replaceAll('{word}', esc(word)).replace(/<text[^>]*><\/text>/g, '');
  const sized = (svg, w, h, kind = '', middle = '') => svg.replace(/<svg\b[^>]*?viewBox=(['"])(.*?)\1[^>]*>/, (_, q, box) => `<svg ${kind}width="${w}" height="${h}" viewBox="${middle || box}" aria-hidden="true">`);
  // On white: the button in the first of the direction's own colours that stands out there, and a light tint under dark words.
  const [button, label] = [[d.brand, d.on], [d.ground, d.ink], [d.ink, d.ground]].find(([c]) => contrast(c, '#ffffff') >= 3) ?? [d.brand, d.on];
  let tint = d.second;
  for (let part = 0.1; light(tint) < 0.72 && part < 1; part += 0.05) tint = mix(d.second, part);
  const [x, y, w, h] = d.mark.match(/viewBox=(['"])(.*?)\1/)[2].split(/[\s,]+/).map(Number);
  const rim = [x - w * 0.2, y - h * 0.2, w * 1.4, h * 1.4].map((n) => +n.toFixed(2));
  writeFileSync(join(to, 'icon.svg'), flat(d.mark).replace(/<svg\b[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${rim.join(' ')}"><rect x="${rim[0]}" y="${rim[1]}" width="${rim[2]}" height="${rim[3]}" fill="${d.ground}"/>`));
  writeFileSync(join(to, 'brand.css'), `/* ${d.title}. Load it after starter.css and scenes.css. */
body[data-look] { --stage: ${d.ground}; --stage-ink: ${d.ink}; --call: ${d.brand}; --on-call: ${d.on}; --brand: ${button}; --on-brand: ${label}; --tint: ${tint}; --voice: "${d.font}", "${near[d.font]}", var(--plain); --loud: ${weight}; --tight: ${tight}em; }
.bar strong { display: flex; align-items: center; gap: 10px; font: var(--loud) 22px/1 var(--voice); letter-spacing: var(--tight); }
`);
  writeFileSync(join(to, 'parts.html'), `<!-- 1. In the head, after scenes.css. Copy brand.css and icon.svg next to the page. -->
<link rel="stylesheet" href="brand.css">
<link rel="icon" href="icon.svg">

<!-- 2. In the header, inside <strong>, before the name -->
${sized(flat(d.mark), 32, 32)}

<!-- 3. EMPTY: the drawn thing is not there. Inside the li whose heading says so, above that heading -->
${sized(flat(d.empty), 200, 140, 'class="unit" ', d.middle)}

<!-- 4. FILLED: the drawn thing is there. Inside the li whose heading says so, above that heading. Something that nobody has collected is still there: filled -->
${sized(flat(d.unit, d.bare ? '' : d.words?.[0]), 200, 140, 'class="unit" ', d.middle)}
`);
}
const parts = today.brand.missing.map((m) => ({ typeface: 'typeface of its own', colour: 'colour of its own', 'icon in the tab': 'icon in the browser tab', 'picture when shared': 'picture when somebody shares the link' })[m] ?? m);
const message = `---
Your page has no ${parts.join(', no ')}. So people may not recognise it next time.
Here are three ways to give it a face. The name and the words stay the same.

${list.map((d, i) => `${'ABC'[i]}. ${d.title} (${[...new Set([colour(d.ground), colour(d.brand)])].join(' and ')}). ${d.why}`).join('\n')}
${brief.pick ? `\nI would take ${brief.pick}, because ${brief.because.replace(/\.$/, '')}.\n` : ''}
Answer A, B or C and I put it on the page: logo, icon, colours, headline font.
Answer "keep" and nothing changes. You can also mix: "A with the colours of C".
---`;
console.log(`RESULT: ${bad.length ? 'LOOK' : 'OK'}${bad.map((f) => `\n  ${f.check}: ${f.message}: ${f.where.slice(0, 4).join(' | ')}`).join('')}
picture: ${drawn.pictures[0]}
ready to put on the page: ${join(out, brief.pick ?? 'A')} (brand.css, icon.svg, parts.html; the same for each letter)
Open the picture and look before the user sees it. Would each mark still be known at the size of a coin? Do the three differ in idea, not only in colour?
Cover the titles: what would a stranger call each mark? A letter, or nothing? Does it look like a logo you know? Then draw it again.
Then send the user the picture and this message, in their language. If you can ask with buttons, make the four answers buttons.
${message}`);
