// The brand gate: does a page have anything that belongs to this company alone? The signs come from brand.js.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Colours and typefaces that come with a toolkit, so that thousands of pages have them. Tailwind, Bootstrap, Material, the browser's own link.
const STOCK_COLOURS = new Set('#6366f1 #4f46e5 #4338ca #818cf8 #3b82f6 #2563eb #1d4ed8 #60a5fa #8b5cf6 #7c3aed #6d28d9 #a78bfa #a855f7 #9333ea #7e22ce #ec4899 #db2777 #0ea5e9 #0d6efd #007bff #0b5ed7 #1976d2 #6200ee #0000ee #551a8b'.split(' '));
const STOCK_FONTS = /^(system-ui|-apple-system|blinkmacsystemfont|ui-sans-serif|ui-serif|sans-serif|serif|segoe ui|arial|helvetica|helvetica neue|times new roman|times|roboto|inter( variable)?|open sans|poppins|geist( sans)?|)$/i;
const STOCK_ICONS = /(^|\/)(vite|react|next|vercel|astro|svelte|nuxt)\.svg$|^data:.*(emoji|<text)/i;

// The large plane of each look in assets/starter/starter.css. A page that still has it wears our clothes, not its own.
const LOOKS = { sun: '#ffcf33', leaf: '#0f4a35', sky: '#b9dcff', coral: '#ff9a7b', night: '#15171e' };
// The button and the headline face of each look. Together on another ground they are still our clothes. (sun: black and a grotesque, which anyone may have)
const PAIRS = { sun: ['', 'Bricolage Grotesque'], leaf: ['#d6f58a', 'Fraunces'], sky: ['#0b2545', 'Schibsted Grotesk'], coral: ['#2b0f08', 'Gabarito'], night: ['#ffd54a', 'Funnel Display'] };
// The colour as the eye sees it (OKLab); below about 0.075 two planes look like the same one.
const eye = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const alike = (a, b) => /^#[0-9a-f]{6}$/.test(a ?? '') && Math.hypot(...eye(a).map((v, i) => v - eye(b)[i])) < 0.075;
// Ground and button alone are enough for leaf, sky and coral. Near-black with yellow, or yellow with black, anyone may have.
/** Which look of the starter base these colours and this font come from, or ''. By the values: a new name does not make them new. */
export const borrowed = (ground, colours, font) => Object.keys(LOOKS).find((k) => LOOKS[k] === ground || (font === PAIRS[k][1] && (alike(ground, LOOKS[k]) || colours.includes(PAIRS[k][0]))) || (/leaf|sky|coral/.test(k) && alike(ground, LOOKS[k]) && colours.some((c) => alike(c, PAIRS[k][0])))) ?? '';

/** What the project itself says: a person has already answered. */
export function said(config) {
  if (config.brand) return `.ui-check.json says: ${config.brand}`;
  const file = resolve('DESIGN.md');
  if (existsSync(file) && /^\s*(##\s*Brand\b|brand:)/im.test(readFileSync(file, 'utf8'))) return 'DESIGN.md describes the brand';
  return '';
}

export function judge(s) {
  const used = s.colours.filter((c) => c.colour !== '#0000ee'); // the browser's own link colour is nobody's choice
  const own = used[0] && !STOCK_COLOURS.has(used[0].colour) ? used[0] : null;
  const stock = s.colours.find((c) => STOCK_COLOURS.has(c.colour));
  const look = s.base ? borrowed(s.base.stage, s.colours.map((c) => c.colour), s.font) : '';
  const font = s.fontLoaded && !STOCK_FONTS.test(s.font);
  const icon = !!s.icon && !STOCK_ICONS.test(s.icon);
  const signs = [
    ['logo', !!s.mark, s.mark ? 'there is a drawn one' : s.name ? `none found; "${s.name}" stands there as plain text` : 'none found'],
    ['typeface', !!font, font ? s.font : `${s.font || 'none'}: ${STOCK_FONTS.test(s.font) ? 'the default of most pages' : 'named, but it did not load'}`],
    ['colour', !!own && !look, look ? `the look "${look}" of the starter base` : own ? `${own.colour} in ${own.jobs} place${own.jobs === 1 ? '' : 's'}` : stock ? `${stock.colour}: the colour a toolkit starts with` : 'black, white and grey only'],
    ['icon in the tab', icon, icon ? 'yes' : s.icon ? 'the one of the toolkit' : 'none'],
    ['picture when shared', !!s.share, s.share ? 'yes' : 'none'],
  ];
  const has = Object.fromEntries(signs.map(([k, yes]) => [k, yes]));
  const count = signs.filter(([, yes]) => yes).length;
  const answer = count >= 3 && !look && (s.mark || s.share) ? 'YES' : s.mark || s.share || (has.colour && has.typeface && icon) ? (count > 1 ? 'PARTLY' : 'NO') : 'NO';
  return { answer, signs, missing: signs.filter(([, yes]) => !yes).map(([k]) => k) };
}

const NEXT = {
  YES: 'It has signs of its own. Keep them exactly as they are: name, logo, colours, typeface. No new palette, no new font.\nThe script sees that a brand is there, not whether it is a good one.',
  PARTLY: 'Something of its own is there. Keep that exactly as it is and complete the rest around it.\nMake the sample picture (references/brand.md), show it to the user with your advice, and wait for the answer. Do not choose a brand for them.',
  NO: 'This page could belong to any company. A new palette alone does not change that.\nMake the sample picture (references/brand.md), show it to the user with your advice, and wait for the answer. Do not choose a brand for them.',
};
export function tell(url, { answer, signs }, words, picture) {
  if (words) return console.log(`\n== ${url}\nBRAND: YES, ${words}. Keep it.`);
  console.log(`\n== ${url}\nBRAND: ${answer}`);
  for (const [name, yes, what] of signs) console.log(`  ${yes ? 'yes' : 'no '}  ${name}: ${what}`);
  console.log(`${NEXT[answer]}${picture ? `\npicture: ${picture}` : ''}`);
}
