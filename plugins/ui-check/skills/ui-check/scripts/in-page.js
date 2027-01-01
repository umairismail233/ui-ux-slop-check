// Runs inside the page and returns what is wrong with it. It only reads: nothing on the page is changed.
// measure.mjs evaluates this file; a Playwright test can too:
//   page.evaluate(`(${readFileSync('.../in-page.js', 'utf8')})({})`)
// Levels: "fix" is measured and wrong; "look" needs an eye on the screenshot before anything is changed.
(options) => {
  const o = { minText: 12, minTap: 24, scale: null, ignore: [], ...options };
  const vw = document.documentElement.clientWidth;
  const touch = o.touch ?? vw <= 600; // a finger, no mouse
  const found = new Map();
  // One line for all of a kind, the worst first: they often have one cause.
  const ranked = (level, check, message, rank, row) => {
    const key = `ranked|${level}|${message}`;
    const item = found.get(key) ?? { level, check, message, count: 0, where: [], rows: [] };
    item.count += 1;
    item.rows.push([rank, row]);
    item.where = item.rows.sort((a, b) => a[0] - b[0]).slice(0, 6).map(([, text]) => text);
    found.set(key, item);
  };
  const add = (level, check, message, el) => {
    const key = `${level}|${check}|${message}`;
    const item = found.get(key) ?? { level, check, message, count: 0, where: [] };
    item.count += 1;
    if (el && item.where.length < 4) item.where.push(name(el));
    found.set(key, item);
  };

  // ---- small helpers
  const styles = new Map();
  const css = (el) => styles.get(el) ?? (styles.set(el, getComputedStyle(el)), styles.get(el));
  const box = (el) => el.getBoundingClientRect();
  const px = (value) => parseFloat(value) || 0;
  const r1 = (n) => Math.round(n * 10) / 10;
  const classes = (el) => (typeof el.className === 'string' ? el.className.trim().split(/\s+/) : []).filter(Boolean);
  const name = (el) => {
    const text = ((el.querySelector('script,style') ? el.innerText : el.textContent) ?? '').trim().replace(/\s+/g, ' ').slice(0, 28);
    const id = el.id ? `#${el.id}` : '';
    const cls = classes(el).slice(0, 2).map((c) => `.${c}`).join('');
    return `${el.tagName.toLowerCase()}${id}${cls}${text ? ` "${text}"` : ''}`;
  };
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  const inFlow = (el) => !['absolute', 'fixed', 'sticky'].includes(css(el).position) && css(el).float === 'none';
  const parentOf = (el) => el.parentElement ?? el.getRootNode()?.host ?? null;
  const drawnText = (el) => el.tagName === 'text' || el.tagName === 'tspan'; // words inside an SVG
  // Turned, stretched or made smaller by transform: what a person sees is not what font-size says.
  const shapes = new Map([[null, [1, 0, 0, 1]]]);
  const linear = (el) => {
    if (shapes.has(el)) return shapes.get(el);
    let m = linear(parentOf(el));
    if (el instanceof SVGGraphicsElement && el.tagName !== 'svg') {
      const c = el.getScreenCTM();
      if (c) m = [c.a, c.b, c.c, c.d];
    } else {
      const s = css(el);
      const own = [];
      const turn = /^(-?[\d.]+)deg$/.exec(s.rotate);
      const grow = /^(-?[\d.]+)(?: (-?[\d.]+))?$/.exec(s.scale);
      if (turn) own.push([Math.cos((turn[1] * Math.PI) / 180), Math.sin((turn[1] * Math.PI) / 180), -Math.sin((turn[1] * Math.PI) / 180), Math.cos((turn[1] * Math.PI) / 180)]);
      if (grow) own.push([+grow[1], 0, 0, +(grow[2] ?? grow[1])]);
      if (s.transform !== 'none') {
        const t = new DOMMatrixReadOnly(s.transform);
        own.push([t.a, t.b, t.c, t.d]);
      }
      for (const [a, b, c, d] of own) m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d];
    }
    shapes.set(el, m);
    return m;
  };
  /** How much wider, how much higher, and turned by how many degrees. */
  const shape = (el) => {
    const [a, b, c, d] = linear(el);
    return { wide: Math.hypot(a, b), high: Math.hypot(c, d), turn: (Math.atan2(b, a) * 180) / Math.PI };
  };
  const sizeOf = (el) => px(css(el).fontSize) * shape(el).high;
  const alignOf = (el) => (drawnText(el) ? { middle: 'center', end: 'right' }[css(el).textAnchor] ?? 'left' : css(el).textAlign);

  // ---- colours, through a canvas so every notation ends as red, green, blue, alpha
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', {
    willReadFrequently: true,
  });
  const parsed = new Map();
  const rgba = (value) => {
    if (!parsed.has(value)) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      parsed.set(value, [r, g, b, a / 255]);
    }
    return parsed.get(value);
  };
  const inkOf = (el) => {
    const fill = drawnText(el) ? css(el).fill : css(el).webkitTextFillColor;
    return rgba(fill && !fill.startsWith('url') && (drawnText(el) || rgba(fill)[3] > 0) ? fill : css(el).color);
  };
  const over = (top, under) => {
    const a = top[3] + under[3] * (1 - top[3]);
    if (!a) return [0, 0, 0, 0];
    return [...[0, 1, 2].map((i) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a), a];
  };
  const light = (c) => {
    const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const boxy = (el) => {
    const s = css(el);
    const border = ['Top', 'Left'].every((d) => px(s[`border${d}Width`]) > 0 && rgba(s[`border${d}Color`])[3] > 0.02);
    return border || rgba(s.backgroundColor)[3] > 0.02 || s.boxShadow !== 'none';
  };

  // ---- every element a person can see
  const skip = o.ignore.length ? o.ignore.join(',') : null;
  const all = [];
  const walk = (root) => {
    for (const el of root.children) {
      if (all.length > 9000) return;
      if (['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'LINK', 'META'].includes(el.tagName)) continue;
      if (skip && el.matches(skip)) continue;
      if (css(el).display === 'none') continue;
      const b = box(el);
      const hiddenText = b.width <= 1.5 && b.height <= 1.5 && css(el).overflow !== 'visible';
      if (hiddenText) continue;
      const seen =
        b.width > 1 && b.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      if (seen) all.push(el);
      if (el.tagName !== 'svg') walk(el);
      if (el.shadowRoot) walk(el.shadowRoot);
    }
  };
  walk(document.body);
  const shown = new Set(all);
  // Words moved out of sight so that an icon stands in their place: nobody reads them on the screen.
  const replaced = (el) => Math.abs(px(css(el).textIndent)) > 500 || px(css(el).fontSize) < 1;
  const texts = all.filter((el) => ownText(el) && el.tagName !== 'svg' && !replaced(el));
  // In a picture for a post the words are often drawn.
  const drawnTexts = o.canvas ? all.filter((el) => el.tagName === 'svg').flatMap((svg) => [...svg.querySelectorAll('text,tspan')]).filter((el) => ownText(el) && !el.closest('defs,symbol,clipPath,mask') && box(el).width > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) : [];
  texts.push(...drawnTexts);

  // ---- 1. Nothing past the edge of the screen
  const spill = document.scrollingElement.scrollWidth - vw;
  const boxed = (el) => {
    for (let p = parentOf(el); p && p !== document.body && p !== document.documentElement; p = parentOf(p))
      if (css(p).overflowX !== 'visible') return true;
    return false;
  };
  // In a picture for a post the edge cuts a photo on purpose; only words must stay inside.
  const past = all.filter((el) => box(el).right > vw + 1 && !boxed(el) && ((spill > 1 && !o.canvas) || ownText(el)));
  const outer = past.filter((el) => !past.includes(parentOf(el)));
  if (spill > 1 && (!o.canvas || outer.length)) add('fix', 'edge', `the page scrolls sideways by ${Math.round(spill)}px`, outer[0]);
  for (const el of outer.slice(0, 6)) add('fix', 'edge', `goes ${Math.round(box(el).right - vw)}px past the right edge`, el);

  // ---- 2. No text cut off
  for (const el of texts) {
    const s = css(el);
    const cut = ['hidden', 'clip'];
    if (cut.includes(s.overflowX) && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
      if (s.textOverflow !== 'ellipsis') add('fix', 'cut text', 'text is cut off at the side', el);
      else if (!el.title && !el.closest('[title],[aria-label]'))
        add('look', 'cut text', 'shortened with … and the full text is nowhere to read', el);
    }
    const clamped = s.webkitLineClamp && s.webkitLineClamp !== 'none';
    if (cut.includes(s.overflowY) && !clamped && el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 3)
      add('fix', 'cut text', 'text is cut off at the bottom', el);
  }

  // ---- 3. Equal things: equal gaps, equal heights, one line
  const rowsOf = (items) => {
    const rows = [];
    for (const el of items) {
      const b = box(el);
      const row = rows.find((r) => Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > Math.min(r.bottom - r.top, b.height) / 2);
      if (row) row.items.push(el);
      else rows.push({ top: b.top, bottom: b.bottom, items: [el] });
    }
    return rows;
  };
  // Boxes that overlap (words of a heading, a chip over the edge) are not a row with gaps.
  const uneven = (gaps) => gaps.length > 1 && gaps.every((g) => g > -1) && Math.max(...gaps) - Math.min(...gaps) > 1.5;
  /** Equal gaps and one far wider at an end: most likely a group of its own. */
  const apart = (gaps) => [gaps.slice(1), gaps.slice(0, -1)].some((rest) => rest.length > 1 && !uneven(rest) && Math.max(...gaps) > 3 * Math.max(4, ...rest) - 0.1);
  const parents = new Set(all.map(parentOf).filter(Boolean));
  for (const parent of parents) {
    if (['TR', 'TBODY', 'THEAD', 'TABLE', 'svg', 'H1', 'H2', 'H3', 'P'].includes(parent.tagName)) continue;
    const kids = [...parent.children].filter((el) => shown.has(el) && inFlow(el) && css(el).display !== 'inline');
    if (kids.length < 2) continue;
    // Stacked blocks whose left edges nearly meet: a slip, not a choice.
    const blocks = kids.filter((el) => box(el).width > 60);
    for (let i = 1; i < blocks.length; i += 1) {
      const [a, b] = [box(blocks[i - 1]), box(blocks[i])];
      const off = Math.abs(a.left - b.left);
      const centred = Math.abs(a.left + a.right - b.left - b.right) < 2;
      if (b.top >= a.bottom - 1 && off > 1.2 && off < 8 && !centred)
        add('fix', 'alignment', `left edge is ${r1(off)}px off from the block above it`, blocks[i]);
    }
    const kind = (el) => `${el.tagName}.${classes(el)[0] ?? ''}`;
    const same = kids.filter((el) => kind(el) === kind(kids[0]));
    if (same.length !== kids.length) continue;
    const rows = rowsOf(kids);
    for (const { items } of rows) {
      if (items.length < 2) continue;
      const sorted = [...items].sort((a, b) => box(a).left - box(b).left);
      const gaps = sorted.slice(1).map((el, i) => r1(box(el).left - box(sorted[i]).right));
      if (uneven(gaps)) add(apart(gaps) ? 'look' : 'fix', 'spacing', `uneven gaps in a row: ${gaps.slice(0, 6).join(', ')}px`, parent);
      const cards = sorted.filter((el) => boxy(el) && el.textContent.trim());
      const heights = cards.map((el) => Math.round(box(el).height));
      if (cards.length > 1 && Math.max(...heights) - Math.min(...heights) > 1)
        add('fix', 'even rows', `boxes in one row have different heights: ${heights.slice(0, 6).join(', ')}px`, parent);
    }
    if (rows.length === kids.length && kids.length > 2) {
      const gaps = kids.slice(1).map((el, i) => r1(box(el).top - box(kids[i]).bottom));
      if (uneven(gaps)) add('fix', 'spacing', `uneven gaps in a column: ${gaps.slice(0, 6).join(', ')}px`, parent);
    }
  }
  // Fields and buttons side by side share a height.
  const fields = all.filter(
    (el) =>
      el.matches('button,select,textarea,input,a') &&
      !el.matches('textarea,[type=checkbox],[type=radio],[type=range],[type=color],[type=file]') &&
      boxy(el) &&
      css(el).display !== 'inline',
  );
  for (let i = 1; i < fields.length; i += 1) {
    const [a, b] = [box(fields[i - 1]), box(fields[i])];
    const near = parentOf(fields[i - 1])?.parentElement?.contains(fields[i]);
    const beside = b.left >= a.right - 1 && b.left - a.right < 40 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 8;
    const diff = Math.abs(a.height - b.height);
    if (near && beside && diff > 1 && diff <= 16)
      add('fix', 'even rows', `side by side but ${Math.round(a.height)}px and ${Math.round(b.height)}px high`, fields[i]);
  }

  // ---- 4. Balance: the label sits in the middle of its button, a box has the same space left and right
  for (const el of all) {
    const s = css(el);
    if (!boxy(el) || !el.textContent.trim() || replaced(el)) continue;
    if (el.matches('button,a,[role=button]') && s.display !== 'inline') {
      const pseudo = ['::before', '::after'].some((p) => !['none', 'normal'].includes(getComputedStyle(el, p).content));
      const range = document.createRange();
      range.selectNodeContents(el);
      const [b, c] = [box(el), range.getBoundingClientRect()];
      const middle = s.textAlign === 'center' || s.justifyContent === 'center';
      const [left, right, top, bottom] = [c.left - b.left, b.right - c.right, c.top - b.top, b.bottom - c.bottom];
      // Beside an icon a little less space is often on purpose.
      const level = el.querySelector('svg,img') ? 'look' : 'fix';
      if (!pseudo && b.height < 80 && middle && Math.abs(left - right) > 3)
        add(level, 'balance', `label is not in the middle: ${r1(left)}px left, ${r1(right)}px right`, el);
      if (!pseudo && b.height < 80 && Math.abs(top - bottom) > 3)
        add(level, 'balance', `label is not in the middle: ${r1(top)}px above, ${r1(bottom)}px below`, el);
    } else if (box(el).width > 120 && px(s.paddingLeft) && px(s.paddingRight)) {
      const [l, r] = [px(s.paddingLeft), px(s.paddingRight)];
      if (Math.abs(l - r) > 1 && !el.matches('input,select,textarea'))
        add('look', 'balance', `more space on one side: ${r1(l)}px left, ${r1(r)}px right`, el);
    }
  }

  // ---- 4b. Symmetry: the same space on both sides, columns that match, no card left alone
  for (const parent of parents) {
    if (['TR', 'TBODY', 'THEAD', 'TABLE', 'svg', 'P', 'LABEL'].includes(parent.tagName)) continue;
    const s = css(parent);
    const p = box(parent);
    const [left, right] = [p.left + px(s.paddingLeft) + px(s.borderLeftWidth), p.right - px(s.paddingRight) - px(s.borderRightWidth)];
    const kids = [...parent.children].filter((el) => shown.has(el) && inFlow(el) && css(el).display !== 'inline' && css(el).transform === 'none');
    if (!kids.length || right - left < 200) continue;
    const rows = rowsOf(kids);
    // One block that nearly sits in the middle: a slip. Far from the middle is a choice.
    for (const { items } of rows) {
      const [l, r] = [Math.min(...items.map((el) => box(el).left)) - left, right - Math.max(...items.map((el) => box(el).right))];
      const wide = right - left - l - r > (right - left) * 0.5;
      const off = Math.abs(l - r);
      if (wide && l > 2 && r > 2 && off > 2 && off <= Math.max(24, (l + r) * 0.2))
        add('fix', 'symmetry', `nearly in the middle: ${r1(l)}px free on the left, ${r1(r)}px on the right`, items[0]);
      if (items.length < 2) continue;
      const widths = items.map((el) => box(el).width);
      const spread = Math.max(...widths) - Math.min(...widths);
      const columns = items.every((el) => box(el).width > 140 && box(el).height > 60);
      if (columns && spread > 2 && spread < Math.max(...widths) * 0.08)
        add('fix', 'symmetry', `columns are nearly the same width: ${widths.map(Math.round).join(', ')}px`, parent);
      const tall = items.map((el) => box(el).height);
      const beside = items.length === 2 && (box(items[0]).right <= box(items[1]).left + 1 || box(items[1]).right <= box(items[0]).left + 1);
      if (columns && beside && Math.max(...tall) - Math.min(...tall) > 160 && Math.min(...tall) < Math.max(...tall) * 0.6)
        add('look', 'symmetry', `one side hangs empty: ${tall.map(Math.round).join('px and ')}px high`, parent);
    }
    const first = rows[0].items.length;
    const last = rows.at(-1).items;
    if (rows.length > 1 && first > 1 && last.length < first && last.every((el) => boxy(el) && box(el).height > 30 && box(el).width < (right - left) * 0.7) && kids.every((el) => el.tagName === kids[0].tagName))
      add('look', 'symmetry', `the last row has ${last.length} of ${first} boxes and leaves a hole`, last[0]);
  }
  for (const el of all) {
    const s = css(el);
    const [t, b] = [px(s.paddingTop), px(s.paddingBottom)];
    if (boxy(el) && box(el).height > 60 && box(el).width > 120 && t && b && Math.abs(t - b) > 2)
      add('look', 'symmetry', `more space on one end: ${r1(t)}px above, ${r1(b)}px below`, el);
  }

  // ---- 4c. Tables: one long cell must not push its column wide, and a phone must not hide half of the columns
  for (const table of all.filter((el) => el.tagName === 'TABLE')) {
    const rows = [...table.rows].filter((row) => shown.has(row) && [...row.cells].every((cell) => cell.colSpan === 1));
    const most = Math.max(0, ...rows.map((row) => row.cells.length));
    const full = rows.filter((row) => row.cells.length === most);
    if (most < 4 || full.length < 3 || css(full[0]).display !== 'table-row') continue;
    const mid = (numbers) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];
    const letters = (cell) => cell.textContent.trim().replace(/\s+/g, ' ').length;
    const columns = [...full[0].cells].map((cell, i) => ({ width: box(cell).width, cells: full.map((row) => row.cells[i]) }));
    columns.forEach((column, i) => {
      // The first column holds names and a column of long texts may be wide; here only one cell is long.
      const usual = mid(columns.filter((_, k) => k && k !== i).map((c) => c.width));
      const longest = [...column.cells].sort((a, b) => letters(b) - letters(a));
      if (i && column.width > usual * 2.2 && column.width - usual > 80 && letters(longest[0]) > 24 && letters(longest[1]) < letters(longest[0]) / 3)
        add('fix', 'table columns', `one long cell makes its column ${Math.round(column.width)}px wide, the others are about ${Math.round(usual)}px`, longest[0]);
    });
    let frame = table;
    while (frame && !(['auto', 'scroll'].includes(css(frame).overflowX) && frame.scrollWidth > frame.clientWidth + 40)) frame = parentOf(frame);
    if (vw > 600 || !frame || frame === document.body || frame === document.documentElement) continue;
    const away = columns.filter((c) => box(c.cells[0]).left > box(frame).right - 12);
    if (away.length / most < 0.3) continue;
    const words = away.flatMap((c) => c.cells).sort((a, b) => letters(b) - letters(a))[0];
    ranked('look', 'out of sight', 'columns of a table that a phone does not show', 0, `${away.length} of ${most} columns, among them ${name(words)}`);
  }

  // ---- 5. Theme: spacing, text sizes, colours and corners come from the system
  const SIDES = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'rowGap', 'columnGap', 'marginTop', 'marginBottom'];
  // Without a stated scale the page tells: some systems count in fives, most in fours.
  const steps = o.scale ? [] : all.filter((el) => el.tagName !== 'svg').flatMap((el) => SIDES.map((side) => px(css(el)[side])).filter((v) => v > 2 && v <= 160 && v % 1 === 0));
  const fives = steps.filter((v) => v % 5 === 0).length > steps.filter((v) => v % 4 === 0).length * 1.25;
  const onScale = (v) =>
    o.scale ? o.scale.some((s) => Math.abs(s - v) < 0.6) : fives ? v <= 2 || v % 5 === 0 : v <= 2 || (v <= 16 ? Math.abs(v - Math.round(v / 2) * 2) < 0.1 : Math.abs(v - Math.round(v / 4) * 4) < 0.1);
  const off = new Map();
  for (const el of all) {
    if (el.tagName === 'svg') continue;
    const s = css(el);
    for (const side of SIDES) {
      const v = r1(px(s[side]));
      if (v <= 0 || v > 160 || onScale(v) || (v > 24 && v % 1)) continue; // 109.3px grows with the screen
      const list = off.get(v) ?? new Set();
      off.set(v, list.add(el));
    }
  }
  const rare = o.canvas ? [] : [...off].sort((a, b) => b[1].size - a[1].size);
  // One line for each kind of slip, the most frequent values first, each with one place to find it.
  const together = (check, message, rows) =>
    rows.length && found.set(`look|${check}|${message}`, { level: 'look', check, message, count: rows.length, where: rows.slice(0, 6) });
  together('theme', `spaces that are not on the scale${fives ? ' (this page counts in fives)' : ''}`, rare.map(([v, els]) => `${v}px, ${els.size} times, first at ${name([...els][0])}`));

  const sizes = new Map();
  for (const el of texts) {
    const v = r1(px(css(el).fontSize));
    sizes.set(v, [...(sizes.get(v) ?? []), el]);
    if (!o.canvas && v < o.minText && !el.closest('sup,sub')) ranked(el.closest('[aria-hidden=true]') ? 'look' : 'fix', 'text size', `text is too small to read (under ${o.minText}px)`, v, `${v}px: ${name(el)}`);
  }
  const list = [...sizes.keys()].sort((a, b) => a - b);
  if (list.length > 9) add('look', 'text size', `${list.length} different text sizes: ${list.join(', ')}px`);
  const twins = [];
  for (let i = 1; i < list.length; i += 1)
    if (list[i] - list[i - 1] < 1) {
      const fewer = sizes.get(list[i]).length < sizes.get(list[i - 1]).length ? list[i] : list[i - 1];
      twins.push(`${list[i - 1]}px and ${list[i]}px, the rarer one at ${name(sizes.get(fewer)[0])}`);
    }
  together('text sizes', 'text sizes that are nearly the same', twins);

  // ---- 5b. Fonts: they load, there are few of them, and running text is easy to read
  const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|math|emoji|system-ui|ui-[a-z-]+|-apple-system|blinkmacsystemfont)$/i;
  const firstFont = (el) => css(el).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
  const present = new Map();
  const isPresent = (family) => {
    if (!present.has(family)) {
      const width = (font) => ((ctx.font = `72px ${font}`), ctx.measureText('mmmwwwiiilll 0123 Qg').width);
      present.set(family, GENERIC.test(family) || ['monospace', 'serif', 'sans-serif'].some((g) => Math.abs(width(`"${family}", ${g}`) - width(g)) > 0.1));
    }
    return present.get(family);
  };
  const families = new Map();
  for (const el of texts) {
    const family = firstFont(el);
    if (!isPresent(family)) add('fix', 'fonts', `the font "${family}" is not there, the browser shows another one`, el);
    if (!el.closest('code,pre,kbd,samp,[aria-hidden=true]')) families.set(family, el);
    const s = css(el);
    const size = px(s.fontSize);
    const words = el.textContent.trim();
    const letters = px(s.letterSpacing) / size;
    if (size < 20 && +s.fontWeight < 350 && words.length > 20) add('look', 'fonts', `thin letters (weight ${s.fontWeight}) at ${r1(size)}px`, el);
    if (size < 20 && letters < -0.025) add('look', 'fonts', `letters pushed together (${letters.toFixed(3)}em) at ${r1(size)}px`, el);
    if (s.textTransform === 'uppercase' && words.length > 40) add('look', 'fonts', 'a whole sentence in capitals is slow to read', el);
    if (s.display === 'inline' || words.length < 80 || o.canvas) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = [...range.getClientRects()].map((r) => Math.round(r.top / (size * 0.6)));
    const lines = new Set(tops).size;
    if (lines < 2) continue;
    const height = px(s.lineHeight) / size || 1.2;
    if (size < 24 && height < 1.3) add('fix', 'fonts', `lines too tight: line height ${height.toFixed(2)}, running text needs about 1.5`, el);
    const long = words.length / lines;
    if (lines > 2 && long > 90) add('look', 'fonts', `lines of about ${Math.round(long)} letters: the eye loses its place, 50 to 75 is easy`, el);
    if (s.textAlign === 'justify') add('look', 'fonts', 'text stretched to both edges leaves holes between words', el);
  }
  // Browsers give fields and buttons a letter of their own, one name without a second choice, until "font: inherit" is set.
  for (const el of all) {
    if (!el.matches('button,select,textarea,input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file],[type=image])')) continue;
    if (!(el.textContent.trim() || el.value || el.placeholder) || replaced(el) || el.closest('[aria-hidden=true]')) continue;
    const [own, page] = [css(el).fontFamily, css(document.body).fontFamily];
    if (own !== page && !own.includes(',') && /^"?(arial|system-ui|-apple-system|blinkmacsystemfont|monospace)"?$/i.test(own)) add('fix', 'fonts', `a field or button has the browser's own font (${own.replace(/"/g, '')}), not the font of the page`, el);
  }
  // A drawing says what its heading says: empty where the thing is not there, filled where it is.
  const units = all.filter((el) => el.matches('svg.unit') && el.parentElement.querySelector('h2,h3'));
  const title = (el) => el.parentElement.querySelector('h2,h3').textContent.trim();
  // "Nobody has collected it": the thing is still there. "Nobody came" can mean both, so it says nothing here.
  const there = (el) => /\bstill (here|there|hanging|lying|on the)\b|\bleft behind\b|\buncollected\b|\b(not( yet)?|nobody( has)?|never) (collected|fetched|picked up)\b/i.test(title(el));
  const gap = (el) => !there(el) && /\b(empty|(nobody|no ?one)(?! (has )?(came|come)\b)|missing|unfilled|untaken|uncovered|still open|left open|is open|not (yet )?(told|taken|covered|filled|done))\b/i.test(title(el));
  const dashed = (el) => !!el.querySelector('[stroke-dasharray]');
  const swapped = units.find((el) => !dashed(el) && gap(el));
  if (swapped && units.some((el) => dashed(el) && !gap(el))) add('fix', 'drawing and words', `the filled drawing stands over "${title(swapped).slice(0, 40)}", the empty one over the other heading`, swapped);
  const ghost = units.find((el) => dashed(el) && there(el));
  if (ghost && units.some((el) => !dashed(el))) add('fix', 'drawing and words', `the empty drawing stands over "${title(ghost).slice(0, 40)}", and that says it is there`, ghost);
  // The marked place of the starter base plays a short scene. It has to end well.
  for (const el of all) {
    const end = el.dataset.then?.split('|').at(-1).trim();
    if (end && /^(marked|missing|nobody|no ?one|none|no|empty|late|open|overdue|waiting|unpaid|failed)$/i.test(end)) add('fix', 'scene end', `the scene ends with "${end}": the trouble is still there`, el);
    // The marked place is solved, and another cell of its row goes on saying "Nobody".
    const left = end && [...(el.closest('tr')?.querySelectorAll('td') ?? [])].find((c) => c !== el && /^(nobody|no ?one|none|no|missing|empty|0( \p{L}+)?)$/iu.test(c.textContent.trim()));
    if (left) add('fix', 'scene end', `the scene ends with "${end}", but "${left.textContent.trim()}" still stands in the same row`, left);
  }
  // A list of steps with one step: the other one got lost.
  for (const el of all) if (el.matches('ol.steps,ul.steps') && el.children.length === 1) add('fix', 'single step', 'a list of steps with only one step', el);
  // Steps or cards side by side: one has a sentence under its heading, its neighbour has none.
  for (const el of all) {
    const items = [...el.children].filter((c) => c.matches('li,article,div,section'));
    if (o.canvas || items.length < 2 || items.length > 6 || items.length !== el.children.length || !items.every((c) => c.querySelectorAll('h2,h3,h4').length === 1 && c.getClientRects().length && c.tagName === items[0].tagName && c.className === items[0].className && c.querySelector('h2,h3,h4').tagName === items[0].querySelector('h2,h3,h4').tagName)) continue;
    const long = (e) => e.innerText.replace(/\s+/g, '').length;
    const rest = items.map((c) => long(c) - long(c.querySelector('h2,h3,h4')) - [...c.querySelectorAll('svg text')].reduce((n, t) => n + t.textContent.replace(/\s+/g, '').length, 0));
    const bare = items.find((c, i) => rest[i] < 3 && !c.querySelector('img,picture,video,canvas'));
    if (bare && rest.some((n) => n > 20)) add('look', 'uneven text', `nothing stands under "${bare.querySelector('h2,h3,h4').innerText.trim().slice(0, 40)}", but its neighbour has a sentence`, bare);
  }
  // One word left alone under a heading or a centred text, and a line that ends with the first word of the next sentence.
  for (const el of all) {
    const s = css(el);
    const balanced = /balance|pretty/.test(s.textWrapStyle ?? s.textWrap);
    if (!(/^H[1-3]$/.test(el.tagName) || (s.textAlign === 'center' && ['P', 'LI'].includes(el.tagName))) || el.textContent.length > 240 || (balanced && !/^H[12]$/.test(el.tagName))) continue;
    const lines = new Map();
    const nodes = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = nodes.nextNode(); n; n = nodes.nextNode())
      for (const word of n.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(n, word.index);
        range.setEnd(n, word.index + word[0].length);
        const b = range.getBoundingClientRect();
        if (b.height) lines.set(Math.round(b.bottom / 6), [...(lines.get(Math.round(b.bottom / 6)) ?? []), word[0]]);
      }
    const rows = [...lines].sort((a, b) => a[0] - b[0]).map(([, words]) => words);
    const cut = /^H[12]$/.test(el.tagName) && rows.slice(0, -1).find((words) => words.length > 2 && /[\p{L}\d]{2}[.?!]$/u.test(words.at(-2)) && /^\p{Lu}\p{L}*$/u.test(words.at(-1)));
    if (cut) ranked('look', 'sentence break', 'a line ends with the first word of the next sentence', 0, `"${cut.join(' ').slice(-40)}" in ${name(el)}`);
    if (!balanced && rows.length > 1 && rows.at(-1).length === 1 && rows.slice(0, -1).every((words) => words.length > 2))
      ranked('look', 'last line', 'one word alone on the last line', /^H/.test(el.tagName) ? 0 : 1, `"${rows.at(-1)[0]}" under ${name(el)}`);
  }
  // Letters that run into each other, and letters pulled out of their shape.
  // Well-made pages set large headings at -0.02 to -0.05em (linear.app, stripe.com, vercel.com): that is closeness, no fault.
  for (const el of texts) {
    if (el.closest('[aria-hidden=true]')) continue;
    const s = css(el);
    const words = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').trim();
    const room = px(s.letterSpacing);
    if (room < px(s.fontSize) * -0.07 && words.length > 2) {
      ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const said = s.textTransform === 'uppercase' ? words.toUpperCase() : words;
      const sides = new Map([...new Set(said)].map((c) => [c, ctx.measureText(c)]));
      const pairs = [...said].slice(1).map((c, i) => [said[i], c]).filter((p) => p.every((c) => /[\p{L}\p{N}]/u.test(c)));
      const meet = (extra) => pairs.filter(([a, b]) => sides.get(a).width - sides.get(a).actualBoundingBoxRight - sides.get(b).actualBoundingBoxLeft + extra < 0).length / (pairs.length || 1);
      if (meet(room) > 0.3) add('fix', 'letters touch', `letters run into each other (letter-spacing ${(room / px(s.fontSize)).toFixed(2)}em)`, el);
    }
    const { wide, high, turn } = shape(el);
    if (high > 0 && Math.abs(wide / high - 1) > 0.06) add('fix', 'squashed letters', `letters are pulled out of shape: ${Math.round((wide / high) * 100)}% of their width`, el);
    if (Math.abs(turn) > 0.3 && Math.abs(turn) < 4) add('look', 'crooked', `text leans by ${r1(Math.abs(turn))} degrees: too little to look meant`, el);
  }
  // Every other text has a typeface that was chosen and loaded, this one has what the browser takes when nobody says anything.
  const loaded = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/^["']|["']$/g, '')));
  if ([...families.keys()].some((f) => loaded.has(f)))
    for (const [family, el] of families) if (!loaded.has(family) && /^(times( new roman)?|serif)$/i.test(family)) add('fix', 'fonts', `one text stands in "${family}", the letters a browser takes when nobody chose any`, el);
  if (families.size > 2) add(o.canvas ? 'fix' : 'look', 'fonts', `${families.size} fonts on one page: ${[...families.keys()].join(', ')}`);

  const tokens = new Set();
  const readRules = (rules) => {
    for (const rule of rules) {
      if (rule.style) for (const p of rule.style) if (p.startsWith('--')) tokens.add(p);
      if (rule.cssRules) readRules(rule.cssRules);
    }
  };
  for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets])
    try {
      readRules(sheet.cssRules);
    } catch {
      /* a stylesheet of another site cannot be read */
    }
  const theme = new Set();
  for (const scope of [document.documentElement, document.body])
    for (const token of tokens) {
      const value = css(scope).getPropertyValue(token).trim();
      if (value && CSS.supports('color', value)) theme.add(rgba(value).slice(0, 3).join());
    }
  if (theme.size > 3) {
    theme.add('255,255,255').add('0,0,0');
    const strange = new Map();
    for (const el of all) {
      const s = css(el);
      const used = [];
      if (ownText(el)) used.push(s.color);
      if (rgba(s.backgroundColor)[3] > 0.02) used.push(s.backgroundColor);
      if (px(s.borderTopWidth) && s.borderTopStyle !== 'none') used.push(s.borderTopColor);
      for (const value of used) {
        const c = rgba(value);
        const near = [...theme].some((t) => t.split(',').every((v, i) => Math.abs(v - c[i]) <= 2));
        if (c[3] > 0.02 && !near) strange.set(value, (strange.get(value) ?? new Set()).add(el));
      }
    }
    const most = [...strange].sort((a, b) => b[1].size - a[1].size);
    together('theme', 'colours that are not in the theme', most.map(([value, els]) => `${value}, ${els.size} times, first at ${name([...els][0])}`));
  }
  const corners = new Set(all.filter(boxy).map((el) => css(el).borderTopLeftRadius).filter((v) => px(v) > 0 && px(v) < 60 && !v.includes('%')));
  if (corners.size > 6) add('look', 'theme', `${corners.size} different corner sizes: ${[...corners].join(', ')}`);

  // ---- 6. Text is readable on its ground
  // A menu over a dark first picture has no colour of its own: what is painted behind it decides, not its parents.
  const painted = all.filter((el) => {
    if (['IMG', 'VIDEO', 'CANVAS', 'svg', 'PICTURE'].includes(el.tagName)) return true;
    const s = css(el);
    return s.backgroundImage !== 'none' || rgba(s.backgroundColor)[3] > 0.3;
  });
  const areas = new Map(painted.map((p) => [p, box(p)]));
  const behind = (el) => {
    const b = box(el);
    const [x, y] = [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
    return painted.filter((p) => {
      const q = areas.get(p);
      return q.left <= x && q.right >= x && q.top <= y && q.bottom >= y && !p.contains(el) && !el.contains(p);
    });
  };
  // Text on a picture or a gradient has no single ground: pixels.js measures it on a photograph of the page.
  const overPicture = [];
  const pale = (level, ratio, need, el, note = '') => ranked(level, 'contrast', `text is hard to read on its ground${note}`, ratio, `${ratio.toFixed(1)}, needs ${need}: ${name(el)}`);
  const colours = (image) => (image.match(/(?:rgba?|hsla?|oklab|oklch|lab|lch|color)\([^()]*\)|#[0-9a-f]{3,8}\b/gi) ?? []).map(rgba);
  for (const el of texts) {
    if (el.closest('[aria-hidden=true],:disabled,[aria-disabled=true],option')) continue;
    const s = css(el);
    let ground = [0, 0, 0, 0];
    let alpha = 1;
    let picture = false;
    let floating = false;
    let letters = null;
    let holder = null; // the element whose plain colour is the ground
    const large = px(s.fontSize) >= 24 || (px(s.fontSize) >= 18.6 && px(s.fontWeight) >= 700);
    const need = large ? 3 : 4.5;
    const later = () => overPicture.length < 80 && overPicture.push({ el, inks: letters?.length ? letters : [inkOf(el)], fixed: !letters?.length, alpha, need, name: name(el), moving: s.textShadow !== 'none' || behind(el).some((p) => ['VIDEO', 'CANVAS'].includes(p.tagName)) });
    for (let p = el; p; p = parentOf(p)) {
      const ps = css(p);
      if (ps.backgroundClip === 'text' && ps.backgroundImage !== 'none') {
        letters ??= colours(ps.backgroundImage);
        picture = true;
        alpha *= px(ps.opacity) || 1;
        continue;
      }
      if (ps.backgroundImage !== 'none') picture = true;
      ground = over(ground, rgba(ps.backgroundColor));
      alpha *= px(ps.opacity) || 1;
      if (ground[3] > 0.99) {
        holder = p;
        break;
      }
      if (ps.position === 'absolute' || ps.position === 'fixed') floating = true;
    }
    if (picture || drawnText(el)) {
      later();
      continue;
    }
    const dark = css(document.documentElement).colorScheme === 'dark';
    const own = ground[3] > 0.99 && ![document.body, document.documentElement].some((p) => css(p).backgroundColor !== 'rgba(0, 0, 0, 0)' && rgba(css(p).backgroundColor).join() === ground.join());
    if (ground[3] <= 0.99) ground = over(ground, dark ? [18, 18, 18, 1] : [255, 255, 255, 1]);
    const ink = inkOf(el);
    const ratio = contrast(over([ink[0], ink[1], ink[2], ink[3] * alpha], ground), ground);
    // In a picture for a post a drawing may lie between the words and the ground. On web pages this rule gave false alarms (basecamp.com).
    const layers = own ? (o.canvas ? behind(el).filter((p) => holder !== el && holder?.contains(p)) : []) : behind(el);
    // Good against the page and yet on a picture that lies behind it.
    if (layers.some((p) => ['IMG', 'VIDEO', 'CANVAS', 'PICTURE', ...(o.canvas ? ['svg'] : [])].includes(p.tagName) || css(p).backgroundImage !== 'none')) {
      later();
      continue;
    }
    if (ratio >= need - 0.05) continue;
    // The layer painted last lies on top; when it is one solid colour the answer is known after all.
    const top = layers.at(-1);
    if (top && css(top).backgroundImage === 'none' && rgba(css(top).backgroundColor)[3] > 0.99) {
      const solid = rgba(css(top).backgroundColor);
      if (contrast(over([ink[0], ink[1], ink[2], ink[3] * alpha], solid), solid) >= need - 0.05) continue;
    }
    // A button whose colour is painted by ::before or ::after: only the photograph knows its ground.
    let drawn = false;
    for (let p = el; p && p !== holder && !drawn; p = parentOf(p)) drawn = ['::before', '::after'].some((part) => { const q = getComputedStyle(p, part); return !['none', 'normal'].includes(q.content) && (rgba(q.backgroundColor)[3] > 0.3 || q.backgroundImage !== 'none'); });
    if (layers.length || drawn) later();
    else if (!/[\p{L}\p{N}]/u.test(el.textContent)) pale('look', ratio, need, el, ' (signs and arrows: fine when they only decorate)');
    else if (alpha < 0.99 && !o.canvas) pale('look', ratio, need, el, ' (faded: fine only when switched off or still appearing)');
    else pale(floating && !o.canvas ? 'look' : 'fix', ratio, need, el);
  }

  // The sample words in an empty field are text too.
  for (const el of all.filter((e) => e.matches('input,textarea') && e.placeholder && !e.value && !e.disabled)) {
    let ground = [0, 0, 0, 0];
    let clear = true;
    for (let p = el; p && ground[3] <= 0.99; p = parentOf(p)) {
      if (css(p).backgroundImage !== 'none' || px(css(p).opacity) < 1) clear = false;
      ground = over(ground, rgba(css(p).backgroundColor));
    }
    if (!clear || ground[3] <= 0.99) continue;
    const s = getComputedStyle(el, '::placeholder');
    const ink = rgba(s.color);
    const ratio = contrast(over([ink[0], ink[1], ink[2], ink[3] * (px(s.opacity) || 1)], ground), ground);
    if (ratio < 4.45) pale('fix', ratio, 4.5, el, ' (the sample text in a field)');
  }

  window.__uiOver = overPicture;

  // ---- 6b. What a mouse does and a finger cannot; what an iPhone does with small fields; bars that stay
  if (touch) {
    const seen = new Set();
    const byHover = (rules) => {
      for (const rule of rules) {
        if (rule.media && !matchMedia(rule.media.mediaText).matches) continue;
        if (rule.cssRules?.length) byHover(rule.cssRules);
        if (!rule.selectorText?.includes(':hover')) continue;
        const s = rule.style;
        if (!(parseFloat(s.opacity) > 0.5 || s.visibility === 'visible' || (s.display && s.display !== 'none'))) continue;
        for (const one of rule.selectorText.split(',').filter((t) => t.includes(':hover'))) {
          let els = [];
          try {
            els = [...document.querySelectorAll(one.replace(/:hover/g, '').replace(/::[\w-]+/g, '').trim() || '*')];
          } catch {
            continue; // a selector this browser does not know
          }
          for (const el of els) {
            const c = css(el);
            const away = c.display === 'none' || c.visibility === 'hidden' || px(c.opacity) < 0.1;
            if (!away || seen.has(el) || !el.textContent.trim() || el.closest('[role=tooltip],[aria-hidden=true]')) continue;
            // A press works too when a button beside it opens the same thing.
            if (parentOf(el)?.querySelector('[aria-expanded],summary')) continue;
            seen.add(el);
            ranked('fix', 'hover only', 'can only be seen with a mouse', 0, name(el));
          }
        }
      }
    };
    for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets])
      try {
        byHover(sheet.cssRules);
      } catch {
        /* a stylesheet of another site cannot be read */
      }
  }
  if (vw <= 600)
    for (const el of all)
      if (el.matches('select,textarea,input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file],[type=submit],[type=button],[type=reset],[type=image])') && px(css(el).fontSize) < 15.95)
        ranked('fix', 'field zoom', 'an iPhone zooms the page in when this field is pressed (text under 16px)', px(css(el).fontSize), `${r1(px(css(el).fontSize))}px: ${name(el)}`);
  // A word cut in two by a narrow box ("May" / "a"). Long words and addresses may break.
  for (const el of all) {
    if (css(el).wordBreak === 'keep-all' || css(el).hyphens === 'auto') continue;
    for (const n of el.childNodes) {
      if (n.nodeType !== 3) continue;
      for (const { 0: word, index } of n.data.matchAll(/[\p{L}\p{N}]{3,18}/gu)) {
        if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u.test(word) || /\S*[@/._]\S*/.test(n.data.slice(Math.max(0, index - 1), index + word.length + 1).trim().replace(/[.]$/, ''))) continue;
        const range = document.createRange();
        range.setStart(n, index);
        range.setEnd(n, index + word.length);
        const tops = [...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top));
        if (tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 6) add('fix', 'broken word', 'a word is cut in two because its box is too narrow', el);
      }
    }
  }
  if (!o.canvas) {
    const vh = innerHeight; // bars stand at the edges of this height, also on a page that is wider than the phone
    const bars = all.filter((el) => ['fixed', 'sticky'].includes(css(el).position) && box(el).width > vw * 0.8 && box(el).height < vh * 0.9 && (box(el).top <= 1 || box(el).bottom >= vh - 1) && !['none'].includes(css(el).pointerEvents));
    const outerBars = bars.filter((el) => !bars.some((other) => other !== el && other.contains(el)));
    // Bars can lie on top of each other or be see-through: count the rows of the screen where one is really in front.
    let taken = 0;
    for (let y = 4; y < vh; y += 8) if (outerBars.some((el) => box(el).top <= y && box(el).bottom >= y && [0.1, 0.5, 0.9].some((x) => el.contains(document.elementFromPoint(vw * x, y))))) taken += 8;
    if (taken > vh * 0.35) add('fix', 'bars', `bars that stay on the screen take ${Math.round((taken / vh) * 100)}% of its height`, outerBars[0]);
    const title = all.find((el) => el.tagName === 'H1');
    if (title && vh < 500 && box(title).height > vh * 0.8) add('look', 'bars', 'the main heading alone fills a phone on its side', title);
  }

  // ---- 7. Fingers, names and pictures
  const controls = all.filter((el) => el.matches('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]'));
  let small = 0;
  const tiny = [];
  // A small target is still easy when nothing else lies within 24px around its middle (WCAG 2.2, 2.5.8).
  const middles = touch ? controls.map((el) => [el, box(el)]) : [];
  const crowded = (el, b) => {
    const [x, y, r] = [(b.left + b.right) / 2, (b.top + b.bottom) / 2, o.minTap / 2];
    return middles.some(([other, q]) => {
      if (other === el || other.contains(el) || el.contains(other)) return false;
      const [dx, dy] = [Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)];
      const less = Math.min(q.width, q.height) < o.minTap - 0.5;
      return Math.hypot(dx, dy) < r - 0.5 || (less && Math.hypot((q.left + q.right) / 2 - x, (q.top + q.bottom) / 2 - y) < o.minTap - 0.5);
    });
  };
  for (const el of controls) {
    if (touch) {
      const target = el.matches('[type=checkbox],[type=radio]') ? (el.closest('label') ?? el.labels?.[0] ?? el) : el;
      const inText = css(el).display === 'inline' && ownText(parentOf(el));
      const b = box(target);
      const least = Math.min(b.width, b.height);
      if (!inText && least < o.minTap - 0.5 && (least < 12 || crowded(target, b))) tiny.push(`${Math.round(b.width)} x ${Math.round(b.height)}px: ${name(el)}`);
      else if (!inText && least < 40) small += 1;
    }
    const named =
      el.ariaLabel || el.getAttribute('aria-labelledby') || el.title || (el.labels?.length ?? 0) > 0 ||
      (!el.matches('input,select,textarea') && (el.textContent.trim() || el.querySelector('img[alt]:not([alt=""]),svg[aria-label],svg title,[aria-label],[title]'))) ||
      el.matches('input[type=submit],input[type=button],input[type=reset]');
    if (!named) add('fix', 'names', 'a control without a name for screen readers', el);
  }
  if (tiny.length) found.set('tiny', { level: 'fix', check: 'tap size', message: `too small to tap (at least ${o.minTap}px)`, count: tiny.length, where: tiny.slice(0, 6) });
  if (small) add('look', 'tap size', `${small} controls are smaller than 40px (at least ${o.minTap}px, 44px is comfortable)`);
  for (const img of all.filter((el) => el.tagName === 'IMG')) {
    if (!img.hasAttribute('alt') && !img.closest('[aria-hidden=true],[role=presentation],[role=none]')) add('fix', 'pictures', 'picture without alt text', img);
    if (img.complete && !img.naturalWidth) add('fix', 'pictures', 'picture does not load', img);
    else if (img.naturalWidth && !['cover', 'contain', 'scale-down', 'none'].includes(css(img).objectFit)) {
      const [real, drawn] = [img.naturalWidth / img.naturalHeight, img.clientWidth / img.clientHeight];
      if (img.clientHeight > 8 && Math.abs(real / drawn - 1) > 0.04) add('fix', 'pictures', 'picture is stretched', img);
    }
  }
  // measure.mjs has asked for every picture once more: is it there, and how many pixels has it really?
  const real = window.__uiPictures ?? {};
  const isSvg = (url) => /\.svg(z)?([?#]|$)|^data:image\/svg/i.test(url);
  for (const el of all) {
    const sources = el.tagName === 'IMG' ? [el.currentSrc] : [css(el).backgroundImage, ...['::before', '::after'].map((p) => getComputedStyle(el, p)).filter((s) => !['none', 'normal'].includes(s.content)).map((s) => s.backgroundImage)].flatMap((v) => [...v.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]));
    for (const url of sources) {
      const size = real[url];
      if (size === 0 && el.tagName !== 'IMG') add('fix', 'pictures', 'picture in the background does not load', el);
      if (!size || isSvg(url)) continue;
      const b = { width: el.clientWidth || box(el).width, height: el.clientHeight || box(el).height };
      const fit = el.tagName === 'IMG' ? css(el).objectFit : css(el).backgroundSize;
      const own = /^([\d.]+)(px|%)( |$)/.exec(fit); // background-size: 1800px auto
      if (el.tagName !== 'IMG' && !own && !['cover', 'contain'].includes(fit)) continue;
      const scale = own ? (own[2] === 'px' ? +own[1] : (b.width * own[1]) / 100) / size[0] : (fit === 'contain' || fit === 'scale-down' ? Math.min : Math.max)(b.width / size[0], b.height / size[1]);
      if (fit === 'none' || fit === 'scale-down' || b.width < 120 || b.height < 60 || css(el).filter.includes('blur') || css(el).imageRendering === 'pixelated') continue;
      // On a web page a tiny picture often lies under the real one while that is loading.
      if (!o.canvas && (url.startsWith('data:') || size[0] < 80 || px(css(el).opacity) < 1)) continue;
      if (scale > 2) ranked('fix', 'pictures', 'picture has too few pixels and looks blurred', -scale, `${size[0]} x ${size[1]}px, drawn ${Math.round(size[0] * scale)} x ${Math.round(size[1] * scale)}px: ${name(el)}`);
    }
  }
  const heads = all.filter((el) => /^H[1-6]$/.test(el.tagName));
  for (let i = 1; i < heads.length; i += 1)
    if (+heads[i].tagName[1] > +heads[i - 1].tagName[1] + 1)
      add('look', 'headings', `${heads[i - 1].tagName} is followed by ${heads[i].tagName}`, heads[i]);
  for (const raw of texts) {
    const own = [...raw.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ');
    if (/\b(undefined|NaN|\[object Object\])\b|\{\{.*?\}\}/.test(own) && !raw.closest('code,pre'))
      add('fix', 'raw values', 'shows a raw value from the code', raw);
    if (/\blorem ipsum\b|\bdolor sit amet\b/i.test(own) || (o.canvas && /\b(your|add|insert|enter) (own )?(text|headline|title|logo|name|company|tagline|message)( goes)? here\b/i.test(own))) add('fix', 'raw values', 'words that only hold a place were left in', raw);
  }

  // ---- 8. A picture for a post: exact size, nothing under the app's own buttons, readable on a phone, even margins
  const sums = [];
  if (o.canvas) {
    const { size, safe, each } = o.canvas;
    const pen = document.createElement('canvas').getContext('2d');
    const pages = each ? [...document.querySelectorAll(each)] : [null];
    if (!pages.length) add('fix', 'size', `nothing on the page matches ${each}`);
    const [W, H] = size;
    let seenPicture = ![document.documentElement, document.body].every((el) => !css(el).backgroundImage.includes('url('));
    pages.forEach((page, index) => {
      const at = page ? box(page) : { left: 0, top: 0, right: W, bottom: H, width: W, height: H };
      const tag = page && pages.length > 1 ? `page ${index + 1}: ` : '';
      if (Math.abs(at.width - W) > 0.6 || Math.abs(at.height - H) > 0.6)
        add('fix', 'size', `${tag}${Math.round(at.width)} x ${Math.round(at.height)}px instead of ${W} x ${H}px`);
      if (!page && ![document.body, document.documentElement].some((el) => ['hidden', 'clip'].includes(css(el).overflowY)) && document.scrollingElement.scrollHeight > H + 1) add('fix', 'size', `the content is ${document.scrollingElement.scrollHeight - H}px taller than the picture`);
      const inside = [...all, ...drawnTexts].filter((el) => (page ? page.contains(el) && el !== page : el !== document.body));
      const ink = [];
      const [steps, edges] = [new Map(), []];
      const alone = []; // texts that stand for themselves, to see whether two of them run into each other
      let words = 0;
      for (const el of inside) {
        if (texts.includes(el)) {
          const range = document.createRange();
          const rects = [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).flatMap((n) => (range.selectNodeContents(n), [...range.getClientRects()]));
          if (!rects.length) continue;
          const t = { left: Math.min(...rects.map((r) => r.left)), top: Math.min(...rects.map((r) => r.top)), right: Math.max(...rects.map((r) => r.right)), bottom: Math.max(...rects.map((r) => r.bottom)) };
          // text-box: trim-both cuts the air over the capitals and under the line: then the letters are measured, not the air.
          for (let up = el; up && up !== page && up !== document.body; up = up.parentElement)
            if ((css(up).textBoxTrim ?? 'none') !== 'none') {
              t.top = Math.max(t.top, box(up).top);
              t.bottom = Math.min(t.bottom, box(up).bottom);
              break;
            }
          // A text block ends where its box ends, not at its longest line.
          const own = box(el);
          if (!el.closest('[aria-hidden=true]')) {
            const size = r1(sizeOf(el));
            steps.set(size, steps.get(size) ?? el);
            if (['left', 'start', 'justify'].includes(alignOf(el)) && (drawnText(el) || css(el).display !== 'inline')) edges.push([t.left - at.left, el]);
          }
          if ((drawnText(el) || !css(el).display.startsWith('inline')) && !el.closest('[aria-hidden=true]') && Math.abs(shape(el).turn) < 5) {
            // Where the letters really stand: from the top of the capitals of the first line to the foot of the last one.
            pen.font = `${css(el).fontStyle} ${css(el).fontWeight} ${css(el).fontSize} ${css(el).fontFamily}`;
            const [up, cap] = ((m) => [m.fontBoundingBoxAscent * shape(el).high, m.actualBoundingBoxAscent * shape(el).high])(pen.measureText('H'));
            const rows = [...new Set(rects.map((r) => Math.round(r.top)))].sort((a, b) => a - b);
            alone.push([t, sizeOf(el), el, { cap, rows, top: rows[0] + up - cap, foot: rows.at(-1) + up }]);
          }
          const block = !drawnText(el) && css(el).display !== 'inline' && own.left > at.left + 2 && own.right < at.right - 2;
          ink.push(boxy(el) ? own : block ? { ...t, left: own.left, right: own.right } : t);
          if (el.closest('[aria-hidden=true]')) continue;
          words += [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').trim().split(/\s+/).length;
          const over = [safe[0] - (t.top - at.top), t.right - at.left - (W - safe[1]), t.bottom - at.top - (H - safe[2]), safe[3] - (t.left - at.left)];
          ['top', 'right', 'bottom', 'left'].forEach((side, i) => over[i] > 1 && add('fix', 'safe zone', `${tag}text is ${Math.round(over[i])}px into the ${side} margin`, el));
          const feed = (sizeOf(el) * 390) / W;
          if (feed < 9) add('fix', 'text size', `${tag}text of ${r1(sizeOf(el))}px is ${r1(feed)}px on a phone: too small`, el);
          else if (feed < 11.5) add('look', 'text size', `${tag}text of ${r1(sizeOf(el))}px is ${r1(feed)}px on a phone: only for side notes`, el);
          // The same size is not the same letter: an elegant serif at 36px has far smaller letters than a plain sans.
          pen.font = `${css(el).fontStyle} ${css(el).fontWeight} ${css(el).fontSize} ${css(el).fontFamily}`;
          const low = css(el).textTransform === 'uppercase' || !/\p{Ll}/u.test(ownText(el) ? el.textContent : '') ? 0 : (pen.measureText('x').actualBoundingBoxAscent * shape(el).high * 390) / W;
          if (low && low < 5.8 && feed >= 9) add('look', 'small letters', `${tag}the small letters are ${r1(low)}px high on a phone (6 or more reads well): this typeface needs a larger size`, el);
          const hit = [rects[0], rects.at(-1)].flatMap((r) => [0.25, 0.5, 0.75].flatMap((f) => [0.5, 0.72].map((d) => document.elementFromPoint(r.left + (r.right - r.left) * f, r.top + (r.bottom - r.top) * d))));
          const lid = hit.find((h) => h && h !== el && !h.contains(el) && !el.contains(h) && (['IMG', 'VIDEO', 'CANVAS', 'image'].includes(h.tagName) || rgba(css(h).backgroundColor)[3] > 0.5 || css(h).backgroundImage.includes('url(') || (h instanceof SVGGeometryElement && (css(h).fill.startsWith('url') || rgba(css(h).fill)[3] * px(css(h).fillOpacity) * px(css(h).opacity) > 0.5))));
          if (lid) add('fix', 'covered', `${tag}text is covered by ${name(lid)}`, el);
        } else if (boxy(el) || ['IMG', 'VIDEO', 'CANVAS'].includes(el.tagName)) ink.push(box(el));
      }
      alone.forEach(([a, sizeA, one], i) => {
        for (const [b, sizeB, two] of alone.slice(i + 1)) {
          const beside = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.bottom - a.top, b.bottom - b.top) / 2;
          if (beside && !one.contains(two) && !two.contains(one) && Math.max(a.left, b.left) - Math.min(a.right, b.right) < Math.max(sizeA, sizeB) * 0.3) add('fix', 'texts touch', `${tag}two texts run into each other`, two);
        }
      });
      // Room between lines. Large letters need more of it than small ones, so it is measured in heights of the capitals.
      const tight = (gap, cap, least, el) => gap > -cap / 2 && gap < cap * least && add('fix', 'tight lines', `${tag}${Math.round(gap)}px between two lines whose letters are ${Math.round(cap)}px high: ${Math.ceil(cap * least)}px or more`, el);
      for (const [a, , one, x] of alone) {
        if (x.rows.length > 1) tight(x.rows[1] - x.rows[0] - x.cap, x.cap, 0.25, one);
        const below = alone.filter(([b, , two, y]) => two !== one && y.top > x.foot - x.cap / 2 && Math.min(a.right, b.right) > Math.max(a.left, b.left)).sort((p, q) => p[3].top - q[3].top)[0];
        if (!below) continue;
        const [, , two, y] = below;
        const head = one.closest('h1,h2,h3');
        tight(y.top - x.foot, Math.max(x.cap, y.cap), head && head === two.closest('h1,h2,h3') && x.cap / y.cap < 1.25 && y.cap / x.cap < 1.25 ? 0.25 : 0.4, two);
      }
      // Things with an edge one can see: a plain box, or a photo without see-through parts. The whole ground is not one of them.
      const sheets = inside.filter((el) => !el.closest('[aria-hidden=true]') || el.tagName !== 'IMG').map((el) => [el, box(el)]).filter(([el, b]) => b.width > W * 0.08 && b.height > H * 0.02 && !(b.width > W * 0.98 && b.height > H * 0.98) && Math.abs(shape(el).turn) < 0.3 && !drawnText(el) && el.tagName !== 'svg' && (rgba(css(el).backgroundColor)[3] > 0.5 || /\.jpe?g([?#]|$)/i.test(el.tagName === 'IMG' ? el.currentSrc : (css(el).backgroundImage.match(/url\("([^"]+)/) ?? [])[1] ?? '')));
      const tone = (el) => (css(el).backgroundImage === 'none' && el.tagName !== 'IMG' ? rgba(css(el).backgroundColor).slice(0, 3).join() : el);
      const groundOf = (el) => { for (let p = parentOf(el); p; p = parentOf(p)) if (rgba(css(p).backgroundColor)[3] > 0.5 || css(p).backgroundImage !== 'none') return tone(p); return '255,255,255'; };
      const visible = sheets.filter(([el]) => tone(el) !== groundOf(el));
      const enough = W * 0.037; // 40px on a picture 1080px wide is air for letters of any size
      for (const [t, , el, x] of alone)
        for (const [sheet, b] of visible) {
          if (el.contains(sheet) && el !== sheet) continue;
          const shared = Math.min(t.right, b.right) - Math.max(t.left, b.left);
          if (shared < (t.right - t.left) * 0.2) continue;
          const wide = b.width > W * 0.5;
          const say = (gap, where, least) => add(gap <= 1 && where !== 'inside' ? 'look' : 'fix', 'tight edge', `${tag}only ${Math.round(gap)}px between letters and the edge of ${name(sheet).slice(0, 40)}: ${Math.ceil(least)}px or more`, el);
          const crossed = [b.top, b.bottom].some((y) => y > x.top + x.cap * 0.1 && y < x.foot - x.cap * 0.1);
          if (crossed && b.height > x.cap * 1.3) {
            // A large headline may lie over the edge of a photo on purpose, small text may not.
            add((x.cap * 390) / W > 20 ? 'look' : 'fix', 'across an edge', `${tag}text lies half on ${name(sheet).slice(0, 40)} and half beside it`, el);
          } else if (x.top >= b.top && x.foot <= b.bottom) {
            const least = Math.min(x.cap * (wide ? 0.4 : 0.22), enough);
            const gap = Math.min(x.top - b.top, b.bottom - x.foot);
            if (gap < least) say(gap, 'inside', least);
          } else {
            const gap = x.top >= b.bottom - 1 ? x.top - b.bottom : b.top - x.foot;
            if (gap > -2 && gap < Math.min(x.cap * 0.4, enough)) say(Math.max(0, gap), 'outside', Math.min(x.cap * 0.4, enough));
          }
        }
      // A strip of ground a few pixels wide between two large areas, or between one and the edge of the picture: nobody meant it.
      const large = visible.filter(([, b]) => b.width > W * 0.4 && b.height > H * 0.08);
      const strips = [];
      for (const [el, b] of large) {
        for (const [other, c] of large) {
          if (other === el || el.contains(other) || other.contains(el)) continue;
          if (Math.min(b.right, c.right) - Math.max(b.left, c.left) > W * 0.3) strips.push([c.top - b.bottom, other]);
          if (Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top) > H * 0.08) strips.push([c.left - b.right, other]);
        }
        const rim = [b.left - at.left, b.top - at.top, at.right - b.right, at.bottom - b.bottom];
        if (!rim.every((v) => Math.abs(v - rim[0]) < 1)) for (const v of rim) strips.push([v, el]);
      }
      const thin = strips.filter(([v]) => v > 0.6 && v < 8);
      if (thin.length && thin.length < 3) for (const [v, el] of thin) add('fix', 'sliver', `${tag}a strip of ${r1(v)}px is left open beside it: let the two meet`, el);
      // Centred text that misses the middle of everything it could be centred on.
      const middle = (b) => (b.left + b.right) / 2;
      for (const [t, , el] of alone) {
        if (alignOf(el) !== 'center') continue;
        const others = [middle(at), ...sheets.filter(([p]) => p.contains(el)).map(([, b]) => middle(b)), ...inside.filter((p) => p.tagName === 'IMG' || p.tagName === 'svg').map((p) => middle(box(p))), ...alone.filter(([, , two]) => two !== el && alignOf(two) === 'center').map(([b]) => middle(b))];
        const off = Math.min(...others.map((m) => Math.abs(m - middle(t))));
        if (off > 4 && off < W * 0.055) add('fix', 'symmetry', `${tag}centred text stands ${Math.round(off)}px beside the middle`, el);
      }
      // Lines of one list: the same size, the same edge, one under the other. Then the same gap.
      const group = [...alone].sort((a, b) => a[3].top - b[3].top);
      for (let i = 0; i + 2 < group.length; i += 1) {
        const three = group.slice(i, i + 3);
        if (!three.every((g) => Math.abs(g[1] - three[0][1]) < 0.5 && (Math.abs(g[0].left - three[0][0].left) < 3 || Math.abs(middle(g[0]) - middle(three[0][0])) < 3))) continue;
        const [one, two] = [three[1][3].top - three[0][3].foot, three[2][3].top - three[1][3].foot];
        if (Math.min(one, two) > 0 && Math.abs(one - two) > Math.max(4, three[0][3].cap * 0.15) && Math.max(one, two) < Math.min(one, two) * 1.8) add('fix', 'spacing', `${tag}lines of one list with ${Math.round(one)}px and ${Math.round(two)}px between them`, three[2][2]);
      }
      // One word left alone at the end of any text that wraps by itself.
      for (const [, , el, x] of alone) {
        const words = el.textContent.trim().split(/\s+/);
        if (drawnText(el) || (sizeOf(el) * 390) / W < 16 || x.rows.length < 2 || words.length < 4 || el.querySelector('br') || /^H[1-3]$/.test(el.tagName)) continue;
        const ends = [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).at(-1);
        const at2 = ends && ends.data.trimEnd().search(/\S+$/);
        if (!ends || at2 < 1) continue;
        const range = document.createRange();
        range.setStart(ends, at2);
        range.setEnd(ends, ends.data.trimEnd().length);
        const last = range.getBoundingClientRect();
        range.setStart(ends, 0);
        range.setEnd(ends, at2);
        const before = [...range.getClientRects()].filter((r) => r.width > 1);
        if (before.length && before.every((r) => r.bottom < last.top + last.height / 2) && last.width < Math.max(...before.map((r) => r.width)) * 0.4) ranked('look', 'last line', 'one word alone on the last line', 1, `"${words.at(-1)}" under ${name(el)}`);
      }
      const free = (list, near, far, start, end) => {
        const own = list.filter((b) => b[near] > start + 2 && b[far] < end - 2);
        return own.length ? [Math.min(...own.map((b) => b[near])) - start, end - Math.max(...own.map((b) => b[far]))] : null;
      };
      const sides = free(ink, 'left', 'right', at.left, at.right);
      if (sides && Math.abs(sides[0] - sides[1]) > 4)
        add(Math.abs(sides[0] - sides[1]) <= 24 ? 'fix' : 'look', 'symmetry', `${tag}margins differ: ${Math.round(sides[0])}px left, ${Math.round(sides[1])}px right`);
      const ends = free(ink, 'top', 'bottom', at.top, at.bottom);
      if (ends && Math.abs(ends[0] - ends[1]) > 24) add('look', 'symmetry', `${tag}margins differ: ${Math.round(ends[0])}px above, ${Math.round(ends[1])}px below`);
      // The sums of a layout: each size is clearly another size, and edges either meet or are clearly apart.
      const ladder = [...steps.keys()].sort((a, b) => b - a);
      // Two lines set to the same width have to differ in size: that is a sum as well.
      const long = (el) => {
        const r = document.createRange();
        r.selectNodeContents(el);
        return r.getBoundingClientRect().width;
      };
      const fitted = (a, b) => Math.abs(long(a) - long(b)) < (at.right - at.left) * 0.02;
      for (let i = 1; i < ladder.length; i += 1)
        if (ladder[i - 1] / ladder[i] < 1.2 && !fitted(steps.get(ladder[i - 1]), steps.get(ladder[i]))) add('look', 'size steps', `${tag}${ladder[i - 1]}px and ${ladder[i]}px are nearly the same size: make them one, or a clear step apart (x 1.25 to x 1.6)`, steps.get(ladder[i]));
      if (ladder.length > 1 && ladder[0] / ladder.at(-1) < 2) add('look', 'size steps', `${tag}nothing is clearly the largest: ${ladder[0]}px against ${ladder.at(-1)}px`, steps.get(ladder[0]));
      const sorted = edges.sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < sorted.length; i += 1) {
        const apart = sorted[i][0] - sorted[i - 1][0];
        if (apart > 3 && apart < 36) add('look', 'edges', `${tag}two left edges ${Math.round(apart)}px apart (${Math.round(sorted[i - 1][0])} and ${Math.round(sorted[i][0])}): let them meet`, sorted[i][1]);
      }
      sums.push({ sizes: ladder, edges: [...new Set(sorted.map(([x]) => Math.round(x)))] });
      if (words > 45) add('look', 'words', `${tag}${words} words: a post is read in two seconds`);
      // Several small things together are a picture too: four keys in a row.
      const drawn = inside.filter((el) => ['IMG', 'VIDEO', 'CANVAS', 'svg'].includes(el.tagName) || css(el).backgroundImage.includes('url('));
      if (drawn.reduce((sum, el) => sum + (box(el).width >= W * 0.15 ? box(el).width * box(el).height : 0), 0) > W * H * 0.1) seenPicture = true;

      // Habits of pictures made by a machine (references/picture-slop.md). Counted on 24 real flyers, cards and infographics.
      const read = inside.filter((el) => texts.includes(el) && !el.closest('[aria-hidden=true]'));
      const count = (el) => (el.textContent.trim().match(/[\p{L}\p{N}]+/gu) ?? []).length;
      const report = (check, message, els) => {
        for (const el of els) add('look', check, tag + message, el);
      };
      // A label: a box of its own around a few words. Cells of a table are not labels.
      const labels = inside.filter((el) => boxy(el) && !el.closest('table,[aria-hidden=true]') && count(el) > 0 && count(el) <= 8 && box(el).width * box(el).height < W * H * 0.2 && ![...el.querySelectorAll('*')].some((c) => shown.has(c) && boxy(c) && count(c)));
      if (labels.length > 2) report('labels', 'three or more boxes, ribbons or badges around a few words: everything shouts, nothing is heard', labels);
      const SIGN = /^(?:\p{Extended_Pictographic}|[\u2713\u2714\u2715-\u2718\u2605\u2606\u2665\ufe0f\u200d\s])+/u;
      const sign = (text) => SIGN.test(text) && !/^[\s©®™↗→←↑↓]+/u.test(text);
      const iconed = new Set();
      for (const el of inside) {
        if (el.matches('svg,img') ? box(el).width <= W * 0.11 : ownText(el) && sign(el.textContent.trim()) && !count(el) && box(el).width <= W * 0.11) {
          let line = el.parentElement;
          if (line && !count(line)) line = line.parentElement; // the icon in a circle of its own
          if (line && line !== page && line !== document.body && count(line) > 0 && count(line) <= 20) iconed.add(line);
        } else if (read.includes(el) && count(el) && (sign(el.textContent.trim()) || sign(getComputedStyle(el, '::before').content.replace(/^"|"$/g, '')))) iconed.add(el);
      }
      const lines = [...iconed].filter((el) => ![...iconed].some((other) => other !== el && el.contains(other)));
      if (lines.length > 2) report('icon list', 'a small icon in front of every line: the words already say it', lines);
      // "Great people • Great food • Great vibes": short parts, no number, no fact.
      const slogans = inside.filter((el) => {
        const text = el.textContent.trim().replace(/\s+/g, ' ');
        if (!text || text.length > 90 || /\d|@|www|\.\w/.test(text) || el.closest('[aria-hidden=true]')) return false;
        const parts = text.split(/\s*[•·|★☆✦♥❤◆]\ufe0f?\s*|[.!]\s+|[.!]$/u).filter((p) => /\p{L}/u.test(p));
        return parts.length > 2 && parts.every((p) => p.split(' ').length <= 3);
      });
      report('slogan', 'three short praises in a row: they fit every company and say nothing', slogans.filter((el) => !slogans.some((other) => other !== el && el.contains(other))));
      const apart = (list) => list.reduce((kept, c) => (kept.some((k) => Math.hypot(k[0] - c[0], k[1] - c[1], k[2] - c[2]) < 60) ? kept : [...kept, c]), []);
      const largest = Math.max(0, ...read.map(sizeOf));
      const big = read.filter((el) => sizeOf(el) >= largest * 0.6);
      const [loud, inks] = [apart(big.map(inkOf)), apart(read.map(inkOf))];
      if (loud.length > 2) report('letter colours', `the headline has ${loud.length} colours`, big);
      else if (inks.length > 4) report('letter colours', `letters in ${inks.length} colours`, read);
      // A thick edge in another colour around the letters, or a hard shadow: the look of a cheap flyer.
      const edged = read.filter((el) => {
        const s = css(el);
        const [line, colour] = drawnText(el) ? [px(s.strokeWidth) * (s.stroke !== 'none'), s.stroke] : [px(s.webkitTextStrokeWidth), s.webkitTextStrokeColor];
        const filled = line > 0 && !colour.startsWith('url') && rgba(colour)[3] > 0.3 && inkOf(el)[3] > 0.5;
        // In another colour it is a border; in the same one it makes the letters fat and closes their holes.
        const other = filled && (Math.hypot(...[0, 1, 2].map((i) => rgba(colour)[i] - inkOf(el)[i])) > 60 || line > px(s.fontSize) * 0.03);
        const shadows = s.textShadow === 'none' ? [] : s.textShadow.split(/,(?![^(]*\))/);
        return other || shadows.length > 3;
      });
      report('outlined letters', 'letters with a line around them, or with a hard shadow', edged);
      if (!read.length) add('look', 'no words', `${tag}no words found. Words inside a photo or a finished picture are not measured: read them yourself`);
      const again = new Map();
      for (const el of read) if (count(el) >= 4) again.set(el.textContent.trim().toLowerCase().replace(/\s+/g, ' '), [...(again.get(el.textContent.trim().toLowerCase().replace(/\s+/g, ' ')) ?? []), el]);
      for (const same of again.values()) if (same.length > 2) add('fix', 'said again', `${tag}the same sentence stands there ${same.length} times`, same[0]);
    });
    if (pages.length && !seenPicture) add('look', 'no picture', 'nothing to look at but words: in a feed the picture stops people, the words come after it');
  }

  // ---- 9. The look nobody chose: habits of generated pages. Each can be right; several together say that nobody decided.
  if (!o.canvas) {
    const signs = [];
    const sign = (what, els) => signs.push(`${what}${els.length > 1 ? `, ${els.length} times` : ''}: ${name(els[0])}`);
    const some = (what, els, least = 1) => els.length >= least && sign(what, els);
    const tone = ([r, g, b]) => {
      const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
      if (max - min < 50) return null; // grey has no hue
      const h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
      return (h * 60 + 360) % 360;
    };
    const violet = (el) => {
      if (!css(el).backgroundImage.includes('gradient')) return false;
      const tones = colours(css(el).backgroundImage).filter((c) => c[3] > 0.4).map(tone).filter((h) => h !== null && h > 220 && h < 345);
      return tones.length > 1 && Math.max(...tones) - Math.min(...tones) > 15;
    };
    const heads = all.filter((el) => /^H[1-3]$/.test(el.tagName));
    const EMOJI = /^(?:\p{Extended_Pictographic}|[\u200d\ufe0f\s])+$/u;
    const bare = (el) => ownText(el) && EMOJI.test(el.textContent.trim()) && !/^[\s©®™↗→←↑↓✓✔]+$/u.test(el.textContent.trim());
    some('a violet to pink gradient', all.filter((el) => violet(el) && css(el).backgroundClip !== 'text' && box(el).width > 80));
    some('heading filled with a gradient', heads.filter((el) => [el, ...el.querySelectorAll('*')].some((e) => css(e).backgroundClip === 'text' && css(e).backgroundImage !== 'none')));
    some('emoji in the place of icons', all.filter((el) => bare(el) && px(css(el).fontSize) >= 18), 2);
    some('emoji in headings and buttons', all.filter((el) => el.matches('h1,h2,h3,button,a') && /[\u{1F300}-\u{1FAFF}\u2728\u26A1]/u.test(el.textContent) && !bare(el) && el.textContent.trim().length < 80));
    some('a coloured glow under a button', all.filter((el) => el.matches('a,button,[role=button]') && colours(css(el).boxShadow).some((c) => c[3] > 0.2 && Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) > 90) && (css(el).boxShadow.match(/-?[\d.]+px/g) ?? []).some((v) => px(v) >= 20)));
    some('cards with one thick coloured edge', all.filter((el) => { const s = css(el); return px(s.borderLeftWidth) >= 3 && px(s.borderRightWidth) <= 1 && px(s.borderTopLeftRadius) > 3 && box(el).height > 40 && tone(rgba(s.borderLeftColor)) !== null; }), 2);
    some('a small label in capitals over every heading', heads.filter((el) => { const p = el.previousElementSibling; return p && shown.has(p) && css(p).textTransform === 'uppercase' && px(css(p).fontSize) <= 14 && p.textContent.trim().length < 40; }), 3);
    some('a pill over the main heading', heads.filter((el) => { const p = el.tagName === 'H1' && el.previousElementSibling; const pill = p && [p, ...p.children].find((e) => shown.has(e) && boxy(e) && px(css(e).borderTopLeftRadius) >= box(e).height / 2 - 1); return pill && px(css(pill).fontSize) <= 14 && pill.textContent.trim().length < 50; }));
    some('three equal cards, each an icon, two words and a sentence', [...parents].filter((el) => {
      const cards = [...el.children].filter((c) => shown.has(c));
      return cards.length === 3 && cards.every((c) => boxy(c) && c.querySelector('h2,h3,h4') && c.textContent.trim().split(/\s+/).length < 40 && [...c.querySelectorAll('svg,img,span,div,i')].some((e) => box(e).width < 72 && (e.matches('svg,img') || bare(e))));
    }));
    if (signs.length > 1) found.set('generated', { level: 'look', check: 'generated look', message: 'habits of pages nobody designed (references/generated-look.md); keep one only if the project chose it', count: signs.length, where: signs });
  }

  const screens = document.scrollingElement.scrollHeight / innerHeight;
  if (!o.canvas && screens > 12) add('look', 'length', `the page is ${Math.round(screens)} screens long`);

  const order = { fix: 0, look: 1 };
  return { seen: all.length, ...(sums.length && { sums }), findings: [...found.values()].sort((a, b) => order[a.level] - order[b.level] || b.count - a.count) };
}
