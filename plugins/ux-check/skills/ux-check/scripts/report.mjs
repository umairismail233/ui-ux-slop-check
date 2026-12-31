#!/usr/bin/env node
// Makes the UX check's report: one HTML file with the feeling curve, the screens and the changes, readable anywhere.
//
//   node report.mjs findings.json report.html
//
// findings.json (every text is shown as it is; leave out what does not apply):
// { "title": "Home page to pilot request", "goal": "…", "reader": "…", "feelings": "First look: seen. …",
//   "first": [{ "why": "…", "old": "…", "new": "…" }],                                    the changes that matter most, at most three
//   "steps": [{ "name": "Home, first screen", "picture": "start-390-1.png", "thinks": "…", "because": "…",
//               "now": ["clear", 0], "should": ["seen", 1], "change": "…" }],              levels -2 to 2; picture path from the JSON file
//   "clear": [{ "question": "What is this?", "answer": "“…”, the words that say it", "mark": "yes", "after": "…" }],   the tell-back in clarity.md: yes, risk or no
//   "lines": [{ "line": "…", "link": "because", "feels": "curious", "new": "…" }],         "new" only where the line changes
//   "path": [{ "action": "Press Start", "answers": ["yes", "risk", "no", "yes"], "why": "…", "instead": "…" }],   answers to the four questions in path.md
//   "cost": "1 click, then 9 questions (8 needed, 4 to type)",                              shown above "path"
//   "names": [{ "thing": "the trial", "found": ["pilot", "demo"], "keep": "pilot" }],
//   "shutOut": ["…"], "notChecked": ["…"], "accent": "#1d6b4f" }
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';

const [from, to] = process.argv.slice(2);
if (!from || !to) {
  console.error('Usage: node report.mjs findings.json report.html');
  process.exit(2);
}
const d = JSON.parse(readFileSync(from, 'utf8'));
const t = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const accent = /^#[0-9a-f]{6}$/i.test(d.accent ?? '') ? d.accent : '#1d6b4f';
const steps = d.steps ?? [];
const wrong = steps.flatMap((s, i) => [s.now, s.should].filter((f) => !Array.isArray(f) || !Number.isInteger(f[1]) || Math.abs(f[1]) > 2).map(() => i + 1));
if (wrong.length) {
  console.error(`Step ${[...new Set(wrong)].join(', ')}: "now" and "should" are written as ["feeling", level], level -2 to 2.`);
  process.exit(2);
}
const MARK = { yes: 'Yes', risk: 'At risk', no: 'No' };
const unclear = (d.path ?? []).findIndex((p) => p.answers?.length !== 4 || p.answers.some((a) => !MARK[a]));
if (unclear >= 0) {
  console.error(`Path, action ${unclear + 1}: "answers" are four words, each "yes", "risk" or "no".`);
  process.exit(2);
}
const vague = (d.clear ?? []).findIndex((c) => !MARK[c.mark]);
if (vague >= 0) {
  console.error(`Clear, question ${vague + 1}: "mark" is "yes", "risk" or "no".`);
  process.exit(2);
}
const table = (label, heads, rows) => `<div class="card scroll" tabindex="0" role="region" aria-label="${label}"><table class="plain"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-is="${heads[i]}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const answer = (a) => `<span class="mark ${a}">${MARK[a]}</span>`;
const picture = (file, name) => {
  if (!file) return '';
  const path = resolve(dirname(from), file);
  if (!existsSync(path)) {
    console.error(`Picture not found: ${path}`);
    process.exit(2);
  }
  const type = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp' }[extname(path).toLowerCase()] ?? 'png';
  return `<img src="data:image/${type};base64,${readFileSync(path).toString('base64')}" alt="${t(name)}">`;
};
const x = (i) => ((i + 0.5) / steps.length) * 100;
const y = (level) => 50 - level * 21;
const path = (key) => steps.map((s, i) => `${i ? 'L' : 'M'}${x(i)} ${y(s[key][1])}`).join(' ');
const section = (title, note, body) => (body ? `<section><h2>${title}</h2>${note ? `<p class="note">${note}</p>` : ''}${body}</section>` : '');
const list = (items) => (items?.length ? `<ul>${items.map((i) => `<li>${t(i)}</li>`).join('')}</ul>` : '');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>UX check: ${t(d.title)}</title>
<style>
:root { --ink: #17201c; --soft: #55615b; --line: #dfe4e1; --back: #f5f7f6; --accent: ${accent}; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--back); color: var(--ink); font: 16px/1.55 system-ui, "Segoe UI", sans-serif; }
main { max-width: 1120px; margin: 0 auto; padding: 48px 24px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 48px; }
h1 { font-size: 32px; line-height: 1.2; margin: 0; } h2 { font-size: 24px; line-height: 1.25; margin: 0 0 8px; } h3 { font-size: 18px; line-height: 1.35; margin: 0; }
p { margin: 0; } .note, small { color: var(--soft); } .note { margin: 0 0 16px; } small { font-size: 14px; display: block; }
.card { background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 24px; }
.three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.three .card { display: grid; gap: 8px; align-content: start; }
header { display: grid; gap: 24px; }
.old { color: var(--soft); text-decoration: line-through; } .new { font-weight: 600; color: var(--accent); }
.curve { position: relative; height: 260px; } .curve svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.curve path, .curve line { fill: none; vector-effect: non-scaling-stroke; } .now { stroke: var(--accent); stroke-width: 3; } .should { stroke: #8b9690; stroke-width: 2; stroke-dasharray: 6 6; }
.dot { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; border-radius: 50%; background: var(--accent); color: #fff; font-size: 14px; font-weight: 600; text-decoration: none; display: grid; place-items: center; }
.dot.low { background: #fff; color: var(--ink); box-shadow: inset 0 0 0 2px var(--ink); } .dot:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
.ends { display: flex; justify-content: space-between; gap: 16px; }
.steps { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.step { display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 24px; } .step.bare { grid-template-columns: minmax(0, 1fr); }
@media (min-width: 961px) { .step:last-child:nth-child(odd) { grid-column: 1 / -1; } }
.step img { width: 140px; height: auto; display: block; border: 1px solid var(--line); border-radius: 8px; }
.step > div { display: grid; gap: 16px; align-content: start; } .facts { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.scroll { overflow-x: auto; padding: 0; } table { border-collapse: collapse; width: 100%; min-width: 760px; } th, td { text-align: left; vertical-align: top; padding: 12px 16px; border-bottom: 1px solid var(--line); } tr:last-child td { border-bottom: 0; } th { font-size: 14px; color: var(--soft); font-weight: 600; }
.mark { font-weight: 600; white-space: nowrap; } .mark::before { content: ''; display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 8px; background: var(--accent); } .mark.risk::before { background: linear-gradient(90deg, var(--ink) 50%, transparent 50%); box-shadow: inset 0 0 0 2px var(--ink); } .mark.no::before { background: #fff; box-shadow: inset 0 0 0 2px var(--ink); }
ul, ol { margin: 0; padding-left: 24px; display: grid; gap: 8px; }
@media (max-width: 960px) { .three, .steps { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) { main { padding: 32px 16px; } .card { padding: 16px; } table, tbody, tr, td { display: block; min-width: 0; } thead, td:empty { display: none; } tr { padding: 16px; border-bottom: 1px solid var(--line); } tr:last-child { border-bottom: 0; } td { padding: 0; border: 0; } table:not(.plain) td:nth-child(3), table:not(.plain) td:nth-child(4) { font-size: 14px; color: var(--soft); } td[data-is]::before { content: attr(data-is) ': '; } .plain td { margin-bottom: 4px; } .plain td::before { font-size: 14px; color: var(--soft); } .plain td:first-child { font-weight: 600; } .plain td:first-child::before { content: none; } .scroll { padding: 0; } .step { grid-template-columns: 96px minmax(0, 1fr); gap: 16px; } .step img { width: 96px; } .facts { grid-template-columns: minmax(0, 1fr); } h1 { font-size: 28px; } .dot { width: 24px; height: 24px; margin: -12px 0 0 -12px; } }
</style></head><body><main>
<header><h1>${t(d.title)}</h1><div class="three">
<div class="card"><small>Goal</small><p>${t(d.goal)}</p></div><div class="card"><small>Reader</small><p>${t(d.reader)}</p></div><div class="card"><small>Should feel</small><p>${t(d.feelings)}</p></div></div></header>
${section('Change first', '', d.first?.length ? `<div class="three">${d.first.map((f) => `<div class="card"><p>${t(f.why)}</p>${f.old ? `<p class="old">${t(f.old)}</p>` : ''}<p class="new">${t(f.new)}</p></div>`).join('')}</div>` : '')}
${section('Is it clear?', 'What a newcomer can say after one look, with the words that told them.', d.clear?.length ? table('Is it clear?', ['They ask', 'Clear?', 'What the page tells them', 'After the change'], d.clear.map((c) => [t(c.question), answer(c.mark), t(c.answer), t(c.after)])) : '')}
${section('How it feels, step by step', 'A prediction, not a measurement. Full line: now. Broken line: where it should be.', steps.length ? `<div class="card"><small>Wants to go on</small><div class="curve"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="100" y1="50" y2="50" stroke="#dfe4e1"/><path class="should" d="${path('should')}"/><path class="now" d="${path('now')}"/></svg>${steps.map((s, i) => `<a class="dot${s.now[1] < 0 ? ' low' : ''}" href="#s${i + 1}" style="left:${x(i)}%;top:${y(s.now[1])}%" aria-label="Step ${i + 1}, ${t(s.name)}: ${t(s.now[0])}">${i + 1}</a>`).join('')}</div><small>Wants to leave</small></div>` : '')}
${section('The journey', '', steps.length ? `<div class="steps">${steps.map((s, i) => `<article class="card step${s.picture ? '' : ' bare'}" id="s${i + 1}">${picture(s.picture, s.name)}<div><h3>${i + 1}. ${t(s.name)}</h3><p><i>${t(s.thinks)}</i></p><div class="facts"><div><small>Feels now</small><p>${t(s.now[0])}</p>${s.because ? `<small>${t(s.because)}</small>` : ''}</div><div><small>Should feel</small><p>${t(s.should[0])}</p></div></div><div><small>Change</small><p${s.change ? ' class="new"' : ''}>${t(s.change || 'None')}</p></div></div></article>`).join('')}</div>` : '')}
${section('The way to the goal, action by action', t(d.cost ?? ''), d.path?.length ? table('The way to the goal', ['Action', 'Expect it?', 'See it?', 'Connect it?', 'Know it worked?', 'Why, and what they do instead'], d.path.map((p) => [t(p.action), ...p.answers.map(answer), t([p.why, p.instead].filter(Boolean).join(' '))])) : '')}
${section('One name for one thing', '', d.names?.length ? table('One name for one thing', ['Thing', 'Names found', 'Keep'], d.names.map((n) => [t(n.thing), t(n.found.join(', ')), `<b>${t(n.keep)}</b>`])) : '')}
${section('Line by line', 'The link is the word that joins a line to the one before it.', d.lines?.length ? `<div class="card scroll" tabindex="0" role="region" aria-label="Line by line"><table><thead><tr><th>#</th><th>Line</th><th>Link</th><th>Feels</th><th>New line</th></tr></thead><tbody>${d.lines.map((l, i) => `<tr><td>${i + 1}</td><td>${t(l.line)}</td><td data-is="Link">${t(l.link)}</td><td data-is="Feels">${t(l.feels)}</td><td class="new">${t(l.new)}</td></tr>`).join('')}</tbody></table></div>` : '')}
${section('Who could feel shut out', '', list(d.shutOut) && `<div class="card">${list(d.shutOut)}</div>`)}
${section('Not checked', '', list(d.notChecked) && `<div class="card">${list(d.notChecked)}</div>`)}
${section('Ask five people', 'From the real audience, on their own phone. The same trouble from two of them is worth repairing.', `<div class="card"><ol><li>Show the start for five seconds, hide it. “What is this? Who is it for? How did it feel?”</li><li>Let them go on and think aloud. Say nothing. Note where they slow down or go back.</li><li>“Where did you nearly leave? What did you still want to know?”</li><li>“Tell a friend in one sentence what it is.”</li></ol></div>`)}
</main></body></html>
`;
writeFileSync(to, html);
console.log(`${resolve(to)}  (${Math.round(html.length / 1024)} KB, ${steps.length} steps, ${d.lines?.length ?? 0} lines)`);
