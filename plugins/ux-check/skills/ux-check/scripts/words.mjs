#!/usr/bin/env node
// Reads a short text (post, caption, ad, headline, email) line by line and names what makes it sound like nobody wrote it.
//
//   node words.mjs --text "Still up? So are we."
//   node words.mjs post.txt            one line of the text on each line
//   node words.mjs post.html           the words of the picture
//     --post          the first line is the headline of a picture: also its length
//     --strict        exit 1 as long as something is found
//     --json          the findings as JSON
//     --self-test     check this script
//
// English only. Every finding is a place to look at, not proof of a fault: a person may have written it on purpose.
// What it cannot see: whether the idea is good, whether a claim is true, whether picture and words need each other.
// Those are the questions in references/post-words.md. Works with Node 18 or newer, no browser.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const any = (...parts) => new RegExp(parts.join('|'), 'i');
// A wide list: for short texts only. walk.mjs uses a shorter one, because long pages need some of these words.
const STOCK = any(
  '\\b(unlock|unleash|elevate|empower|supercharge|revolutioni[sz]|streamlin|transform)(e|s|es|ing|ed)?\\b(?! (fault|station|the door))',
  '\\b(seamless|effortless|hassle[- ]free|stress[- ]free|cutting[- ]edge|state[- ]of[- ]the[- ]art|next[- ]gen|world[- ]class|best[- ]in[- ]class|game[- ]chang|one[- ]stop|top[- ]notch|second to none|unparalleled|unmatched|unforgettable|must[- ]have)',
  '\\b(innovative|bespoke|curated|holistic|robust|synergy|leverage|vibrant|boasts?|nestled|delve|tapestry|testament to)\\b',
  '\\b(trusted|perfect) partner\\b|\\bfor all your\\b.*\\bneeds\\b|\\b(got|have) you covered\\b|\\blook no further\\b|\\bto the next level\\b|\\bslips? through the cracks\\b',
  '\\b(crafted|made|baked) with (love|care|passion)\\b|\\bpassion(ate)? (for|about)\\b|\\bpride ourselves\\b|\\bquality you can\\b|\\bexperience the (difference|magic|joy|taste|power)\\b|\\bthe perfect (blend|balance|mix)\\b|\\bwhere [\\w ]{3,25} meets\\b|\\bsay goodbye to\\b',
);
const PRAISE = /\b(professional|reliable|affordable|experienced|friendly|dedicated|exceptional|excellent|excellence|amazing|premium|quality|outstanding|stunning|beautiful|delicious|elegant|crisp|refreshing|lively|authentic|unique|powerful|fast|faster|smarter|better|smooth|bold|fresh|warm|endless|memorable|trusted|modern|intuitive|simple|easy)\b/gi;
const CONTRAST = any(
  "\\b(not|n['’]t|never) (just|only|merely|simply|about)\\b",
  '\\bmore than (just )?an? \\w+[.!]?$',
  "\\b(isn['’]t|is not|aren['’]t|not) [^.!?,;—–-]{2,40}[.,;—–-]+ ?(it|they|this|that)['’ ]?(s|re|is|are)\\b",
  "\\bnot because\\b[^.]{2,60}\\. because\\b",
);
const RUNUP = any(
  "^(in today['’]s|in a world|in an (age|era)|imagine\\b|picture this|ever wonder|have you ever|are you (ready|tired|looking|struggling)|ready (to|for)\\b|looking for\\b|want to\\b|let['’]s (dive|talk|be)|here['’]s (the thing|what|why|how)|the (result|best part|catch|truth|secret)\\?|guess what|attention\\b|happy (mon|tues|wednes|thurs|fri)day)",
  "\\b(we['’]re|we are|i['’]m|i am) (so )?(excited|thrilled|proud|delighted|happy) to\\b|\\bi hope (this|you)\\b|\\bwhat you need to know\\b|\\bnobody (tells|talks)\\b",
);
const LESSON = any(
  "^(and )?that(['’]s| is|s) (it|the (power|real|whole|point|beauty|difference|magic|kind)|what|why|how)\\b",
  '^because (you|your|every|we)\\b[^.]*\\b(deserves?|matters?|worth)\\b|\\byou deserve\\b',
  "\\bsimple as that\\b|\\bspeaks for itself\\b|\\bmakes all the difference\\b|\\b(at|in) (its|the) (core|heart)\\b|\\bwhat really matters\\b|\\bis (the|a) (currency|language|heart|soul|key) (of|to)\\b",
);
// ", ensuring nothing is lost": a comment hung onto a fact.
const TAIL = /,\s*(thus |thereby )?(ensuring|underscoring|highlighting|showcasing|reflecting|demonstrating|emphasi[sz]ing|solidifying|cementing|making it (the|an?) (perfect|ideal|great))\b/i;
const NOS = /\bno [\w' -]{2,30}[,.] (and )?no [\w' -]{2,30}[,.] (and )?no\b|\b(minutes|hours|days|seconds), not (hours|days|weeks|months)\b/i;
const OFFICE = /\bany inconvenience\b|\bgreat question\b|\bit['’]?s important to\b|\bserves as (a|an|the)\b|\badditionally\b|\bfurthermore\b|\bmoreover\b|\bbreathtaking\b/i;
const PRESSURE = /\b(don['’]?t miss|hurry|last chance|act (now|fast)|before it['’]?s (too late|gone)|limited[- ]time|ends (soon|today|tonight)|only \d+ (\w+ )?(left|remaining)|selling fast|while (stocks?|supplies) last)\b/i;
const CLAIM = /\b\d[\d,.]*\s?(k|m|million|thousand)?\+|#1\b|\bnumber one\b|\b(trusted|loved|used) by\b|\bthe (best|leading|finest|greatest|most trusted)\b[^.?!]{0,30}\b(in (town|the)|around|ever|guaranteed)\b|\b(award[- ]winning|industry[- ]leading|satisfaction guaranteed)\b/i;
const HEDGE = /\b(can|may|could|might) (help|potentially|possibly)\b|\bhelps? (you|companies|businesses|people|teams) [^.]{0,40}\bup to \d|\bpotentially\b/i;
const EMPTY_STEP = /\b(contact us|get in touch|visit our website|reach out)( today| now)?( to learn more| for more)?[.!]*$|^(learn|read|see|discover|find out) more\b.{0,4}$|^link in bio[.!]*$|\bdon['’]t hesitate\b|\bto learn more\b/i;
const FACT = /\d|\b(mon|tues|wednes|thurs|fri|satur|sun)day|\b(january|february|march|april|june|july|august|september|october|november|december)\b|\b(midnight|noon|street|road|lane|free)\b/i;
const count = (text, re) => (text.match(re) ?? []).length;
const wordsIn = (text) => (text.match(/[\p{L}\p{N}$€£’'-]+/gu) ?? []).length;

/** Three short pieces in a row: "Smooth. Bold. Ready in seconds." or "crisp, clean and elegant" when two of them only praise. */
function threes(line) {
  const bits = line.split(/(?<=[.!])\s+/).map((s) => s.replace(/[.!]+$/, '')).filter(Boolean);
  for (let i = 0; i + 2 < bits.length; i++) {
    const row = bits.slice(i, i + 3);
    if (row.every((b) => wordsIn(b) <= 3 && !/\d/.test(b)) && count(row.join(' '), PRAISE) >= 2) return row.join('. ');
  }
  const list = line.match(/\b([\w-]+), ([\w-]+(?: [\w-]+)?),? (?:and|&) ((?:more )?[\w-]+)/i);
  return list && count(list[0], PRAISE) >= 2 ? list[0] : null;
}

const SAY = {
  'any company': 'every company says this. Put in what only this one can say, or take it out',
  'praise': 'praise, nothing to picture. Say the thing that makes it so',
  'not x but y': 'nobody said the first half. Say the second half alone',
  'run-up': 'the text clears its throat. Start with the point',
  'lesson': 'tells the reader what to think of it. Stop one line earlier',
  'threes': 'three pieces for the rhythm. Keep the one that says something',
  'pressure': 'hurries the reader. Only when it is true, and then with the date or the number',
  'says who': 'a claim without its proof. Put the source beside it or make the claim smaller',
  'hung on': 'a comment hung onto the fact. End at the fact',
  'no, no, no': 'lists what is not there. Say what there is',
  'office words': 'nobody says this to a person. Say it as you would at the counter',
  'hedge': 'says it and takes it back. Say what it does, for whom',
  'empty step': 'says nothing about what happens. Name what they get: "Call 555 0142, a person answers"',
  'nothing to check': 'no number, day, place or price in the whole text: nobody can act on it or prove it wrong',
  'about us': 'every line starts with the company. Start one with the reader and their moment',
  'long headline': 'more than 8 words on a picture. Move the rest to the second line or the caption',
};

/** @param {string[]} lines @returns {{kind: string, line: number, text: string, why: string}[]} */
export function readWords(lines, { post = false } = {}) {
  const found = [];
  const add = (kind, i) => found.push({ kind, line: i + 1, text: lines[i] ?? '', why: SAY[kind] });
  lines.forEach((line, i) => {
    if (STOCK.test(line)) add('any company', i);
    const three = threes(line);
    if (three) add('threes', i);
    else if (count(line, PRAISE) >= 2 && !FACT.test(line)) add('praise', i);
    if (CONTRAST.test(line)) add('not x but y', i);
    // The run-up may also stand after the first sentence of a line.
    if (line.split(/(?<=[.!?])\s+/).some((s) => RUNUP.test(s))) add('run-up', i);
    if (line.split(/(?<=[.!?])\s+/).some((s) => LESSON.test(s))) add('lesson', i);
    if (PRESSURE.test(line)) add('pressure', i);
    if (CLAIM.test(line)) add('says who', i);
    if (TAIL.test(line)) add('hung on', i);
    if (NOS.test(line)) add('no, no, no', i);
    if (OFFICE.test(line)) add('office words', i);
    if (HEDGE.test(line)) add('hedge', i);
    if (EMPTY_STEP.test(line)) add('empty step', i);
  });
  const all = lines.join(' ');
  if (lines.length >= 3 && !FACT.test(all)) add('nothing to check', 0);
  if (lines.length >= 3 && lines.filter((l) => /^(we|our|at [A-Z])\b/i.test(l)).length > lines.length / 2 && !/\byou(r|rs)?\b/i.test(all)) add('about us', 0);
  if (post && lines[0] && wordsIn(lines[0]) > 8) add('long headline', 0);
  return found;
}

/** The visible words of a simple HTML file, one block a line. */
export const fromHtml = (html) =>
  html
    .replace(/<(script|style|title|svg|template)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, ' ')
    .replace(/<\/(p|h\d|li|div|dt|dd|td|section|a|button)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|nbsp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', nbsp: ' ', lt: '<', gt: '>', quot: '"', '#39': "'" })[e])
    .split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).filter(Boolean);

const TEST = {
  'any company': ['Elevate your mornings'], 'threes': ['Smooth. Bold. Ready in seconds.', 'Fresh, warm and unforgettable moments'], 'praise': ['Exceptional service by a friendly team'],
  'not x but y': ['It is not just bread, it is an experience.'], 'run-up': ['Ready to ride again?'], 'lesson': ['Because your safety matters.'], 'pressure': ['Only 3 slots left, hurry!'],
  'says who': ['Loved by 10,000+ riders', 'The best locksmith in town'], 'hedge': ['We can help you save'], 'hung on': ['We sync it every hour, ensuring nothing is lost.'], 'no, no, no': ['No forms, no calls, no waiting.'], 'office words': ['We apologize for any inconvenience.'], 'empty step': ['Contact us today to learn more.'],
  'nothing to check': ['Bread for you', 'From our oven', 'Come and see'], 'about us': ['We bake bread at 5', 'We open at 6', 'Our oven is old'], 'long headline': ['This is a headline with far too many words on it'],
};
const CLEAN = [
  ['Still up? So are we.', 'Halden Bakery, from 4 am', 'Croissant and coffee $5 until 6 am', 'Monday to Saturday, 12 Mill Lane'],
  ['Psssssss', 'That was your tyre.', '$18, fixed while you wait', 'No appointment. Tobin Cycles, 40 Canal Street'],
  ['There it is.', 'Locked out? 555 0142', 'Averill Locks, day and night. You hear the price before we come.'],
  ['These shoes have had one careful owner.', 'She was three.', 'Twice Round, used shoes for children, cleaned, from $9'],
  ['Bread, milk and eggs', 'The shop is open until midnight.', 'We do not deliver on Sundays, only on weekdays.'],
];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const flag = (name) => args.includes(name) && args.splice(args.indexOf(name), 1).length > 0;
  const [selfTest, strict, json, post] = ['--self-test', '--strict', '--json', '--post'].map(flag);
  if (selfTest) {
    const missed = Object.entries(TEST).filter(([kind, lines]) => {
      const sets = ['nothing to check', 'about us'].includes(kind) ? [lines] : lines.map((l) => [l]);
      return !sets.every((set) => readWords(set, { post: true }).some((f) => f.kind === kind));
    });
    const wrong = CLEAN.flatMap((lines) => readWords(lines, { post: true }));
    console.log(`planted faults found: ${Object.keys(TEST).length - missed.length} of ${Object.keys(TEST).length}${missed.length ? `, missed: ${missed.map(([k]) => k).join(', ')}` : ''}`);
    console.log(`false alarms on clean texts: ${wrong.length}`);
    for (const f of wrong) console.log(`  ${f.kind}: "${f.text}"`);
    process.exit(missed.length || wrong.length ? 1 : 0);
  }
  const at = args.indexOf('--text');
  const text = at >= 0 ? args[at + 1] : args[0] && readFileSync(args[0], 'utf8');
  if (!text) {
    console.error('Give a text: words.mjs post.txt, words.mjs post.html, or words.mjs --text "…"');
    process.exit(2);
  }
  const lines = at < 0 && /\.html?$/i.test(args[0]) ? fromHtml(text) : text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const found = readWords(lines, { post });
  if (json) console.log(JSON.stringify({ lines, found }, null, 2));
  else {
    lines.forEach((l, i) => console.log(`${String(i + 1).padStart(3)}  ${l}`));
    console.log(found.length ? '\nTO JUDGE' : '\nNothing a script can see. Now the questions in references/post-words.md.');
    for (const f of found) console.log(`  [${f.kind}] line ${f.line}: ${f.why}`);
  }
  process.exitCode = strict && found.length ? 1 : 0;
}
