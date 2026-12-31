// Runs inside the page and returns what is wrong with it. It only reads: nothing on the page is changed.
// measure.mjs evaluates this file; a Playwright test can too:
//   page.evaluate(`(${readFileSync('.../in-page.js', 'utf8')})({})`)
// Levels: "fix" is measured and wrong; "look" needs an eye on the screenshot before anything is changed.
(options) => {
  const o = { minText: 12, minTap: 24, scale: null, ignore: [], ...options };
  const vw = document.documentElement.clientWidth;
  const found = new Map();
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
    const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 28);
    const id = el.id ? `#${el.id}` : '';
    const cls = classes(el).slice(0, 2).map((c) => `.${c}`).join('');
    return `${el.tagName.toLowerCase()}${id}${cls}${text ? ` "${text}"` : ''}`;
  };
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  const inFlow = (el) => !['absolute', 'fixed', 'sticky'].includes(css(el).position) && css(el).float === 'none';
  const parentOf = (el) => el.parentElement ?? el.getRootNode()?.host ?? null;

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
  const texts = all.filter((el) => ownText(el) && el.tagName !== 'svg');

  // ---- 1. Nothing past the edge of the screen
  const spill = document.scrollingElement.scrollWidth - vw;
  const boxed = (el) => {
    for (let p = parentOf(el); p && p !== document.body && p !== document.documentElement; p = parentOf(p))
      if (css(p).overflowX !== 'visible') return true;
    return false;
  };
  const past = all.filter((el) => box(el).right > vw + 1 && !boxed(el) && (spill > 1 || ownText(el)));
  const outer = past.filter((el) => !past.includes(parentOf(el)));
  if (spill > 1) add('fix', 'edge', `the page scrolls sideways by ${Math.round(spill)}px`, outer[0]);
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
  const uneven = (gaps) => gaps.length > 1 && Math.max(...gaps) - Math.min(...gaps) > 1.5;
  const parents = new Set(all.map(parentOf).filter(Boolean));
  for (const parent of parents) {
    if (['TR', 'TBODY', 'THEAD', 'TABLE', 'svg'].includes(parent.tagName)) continue;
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
      if (uneven(gaps)) add('fix', 'spacing', `uneven gaps in a row: ${gaps.slice(0, 6).join(', ')}px`, parent);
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
    if (!boxy(el) || !el.textContent.trim()) continue;
    if (el.matches('button,a,[role=button]') && s.display !== 'inline') {
      const pseudo = ['::before', '::after'].some((p) => !['none', 'normal'].includes(getComputedStyle(el, p).content));
      const range = document.createRange();
      range.selectNodeContents(el);
      const [b, c] = [box(el), range.getBoundingClientRect()];
      const middle = s.textAlign === 'center' || s.justifyContent === 'center';
      const [left, right, top, bottom] = [c.left - b.left, b.right - c.right, c.top - b.top, b.bottom - c.bottom];
      if (!pseudo && b.height < 80 && middle && Math.abs(left - right) > 3)
        add('fix', 'balance', `label is not in the middle: ${r1(left)}px left, ${r1(right)}px right`, el);
      if (!pseudo && b.height < 80 && Math.abs(top - bottom) > 3)
        add('fix', 'balance', `label is not in the middle: ${r1(top)}px above, ${r1(bottom)}px below`, el);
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
      if (columns && items.length === 2 && Math.max(...tall) - Math.min(...tall) > 160 && Math.min(...tall) < Math.max(...tall) * 0.6)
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

  // ---- 5. Theme: spacing, text sizes, colours and corners come from the system
  const onScale = (v) =>
    o.scale ? o.scale.some((s) => Math.abs(s - v) < 0.6) : v <= 2 || (v <= 16 ? Math.abs(v - Math.round(v / 2) * 2) < 0.1 : Math.abs(v - Math.round(v / 4) * 4) < 0.1);
  const off = new Map();
  for (const el of all) {
    if (el.tagName === 'svg') continue;
    const s = css(el);
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'rowGap', 'columnGap', 'marginTop', 'marginBottom']) {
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
  together('theme', 'spaces that are not on the scale', rare.map(([v, els]) => `${v}px, ${els.size} times, first at ${name([...els][0])}`));

  const sizes = new Map();
  for (const el of texts) {
    const v = r1(px(css(el).fontSize));
    sizes.set(v, [...(sizes.get(v) ?? []), el]);
    if (!o.canvas && v < o.minText && !el.closest('sup,sub')) add(el.closest('[aria-hidden=true]') ? 'look' : 'fix', 'text size', `text of ${v}px is too small to read`, el);
  }
  const list = [...sizes.keys()].sort((a, b) => a - b);
  if (list.length > 9) add('look', 'text size', `${list.length} different text sizes: ${list.join(', ')}px`);
  const twins = [];
  for (let i = 1; i < list.length; i += 1)
    if (list[i] - list[i - 1] < 1) {
      const fewer = sizes.get(list[i]).length < sizes.get(list[i - 1]).length ? list[i] : list[i - 1];
      twins.push(`${list[i - 1]}px and ${list[i]}px, the rarer one at ${name(sizes.get(fewer)[0])}`);
    }
  together('text size', 'text sizes that are nearly the same', twins);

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
  if (families.size > 2) add('look', 'fonts', `${families.size} fonts on one page: ${[...families.keys()].join(', ')}`);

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
  const behind = (el) => {
    const b = box(el);
    const [x, y] = [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
    return painted.filter((p) => {
      const q = box(p);
      return q.left <= x && q.right >= x && q.top <= y && q.bottom >= y && !p.contains(el) && !el.contains(p);
    });
  };
  for (const el of texts) {
    if (el.closest('[aria-hidden=true],:disabled,[aria-disabled=true],option')) continue;
    const s = css(el);
    let ground = [0, 0, 0, 0];
    let alpha = 1;
    let picture = false;
    let floating = false;
    for (let p = el; p; p = parentOf(p)) {
      const ps = css(p);
      if (ps.backgroundImage !== 'none' || ps.backgroundClip === 'text') picture = true;
      if (picture) break;
      ground = over(ground, rgba(ps.backgroundColor));
      if (ground[3] > 0.99) break;
      alpha *= px(ps.opacity) || 1;
      if (ps.position === 'absolute' || ps.position === 'fixed') floating = true;
    }
    if (picture) continue;
    const dark = css(document.documentElement).colorScheme === 'dark';
    const own = ground[3] > 0.99 && ![document.body, document.documentElement].some((p) => css(p).backgroundColor !== 'rgba(0, 0, 0, 0)' && rgba(css(p).backgroundColor).join() === ground.join());
    if (ground[3] <= 0.99) ground = over(ground, dark ? [18, 18, 18, 1] : [255, 255, 255, 1]);
    const ink = rgba(s.color);
    const ratio = contrast(over([ink[0], ink[1], ink[2], ink[3] * alpha], ground), ground);
    const large = px(s.fontSize) >= 24 || (px(s.fontSize) >= 18.6 && px(s.fontWeight) >= 700);
    const need = large ? 3 : 4.5;
    if (ratio >= need - 0.05) continue;
    const layers = own ? [] : behind(el);
    // The layer painted last lies on top; when it is one solid colour the answer is known after all.
    const top = layers.at(-1);
    if (top && css(top).backgroundImage === 'none' && rgba(css(top).backgroundColor)[3] > 0.99) {
      const solid = rgba(css(top).backgroundColor);
      if (contrast(over([ink[0], ink[1], ink[2], ink[3] * alpha], solid), solid) >= need - 0.05) continue;
    }
    const message = `text is hard to read: contrast ${ratio.toFixed(1)}, needs ${need}`;
    if (layers.length) add('look', 'contrast', 'text lies over another layer or picture: read it on the screenshot', el);
    else if (alpha < 0.99) add('look', 'contrast', `${message} (faded: fine only if it is switched off or still appearing)`, el);
    else add(floating ? 'look' : 'fix', 'contrast', message, el);
  }

  // ---- 7. Fingers, names and pictures
  const controls = all.filter((el) => el.matches('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]'));
  let small = 0;
  const tiny = [];
  for (const el of controls) {
    if (vw <= 600) {
      const target = el.matches('[type=checkbox],[type=radio]') ? (el.closest('label') ?? el.labels?.[0] ?? el) : el;
      const inText = css(el).display === 'inline' && ownText(parentOf(el));
      const b = box(target);
      const least = Math.min(b.width, b.height);
      if (!inText && least < o.minTap - 0.5) tiny.push(`${Math.round(b.width)} x ${Math.round(b.height)}px: ${name(el)}`);
      else if (!inText && least < 40) small += 1;
    }
    const named =
      el.ariaLabel || el.getAttribute('aria-labelledby') || el.title || (el.labels?.length ?? 0) > 0 ||
      (!el.matches('input,select,textarea') && (el.textContent.trim() || el.querySelector('img[alt]:not([alt=""]),svg[aria-label],svg title,[aria-label]'))) ||
      el.matches('input[type=submit],input[type=button],input[type=reset]');
    if (!named) add('fix', 'names', 'a control without a name for screen readers', el);
  }
  if (tiny.length) found.set('tiny', { level: 'fix', check: 'tap size', message: `too small to tap (at least ${o.minTap}px)`, count: tiny.length, where: tiny.slice(0, 6) });
  if (small) add('look', 'tap size', `${small} controls are smaller than 40px (at least ${o.minTap}px, 44px is comfortable)`);
  for (const img of all.filter((el) => el.tagName === 'IMG')) {
    if (!img.hasAttribute('alt')) add('fix', 'pictures', 'picture without alt text', img);
    if (img.complete && !img.naturalWidth) add('fix', 'pictures', 'picture does not load', img);
    else if (img.naturalWidth && !['cover', 'contain', 'scale-down', 'none'].includes(css(img).objectFit)) {
      const [real, drawn] = [img.naturalWidth / img.naturalHeight, img.clientWidth / img.clientHeight];
      if (img.clientHeight > 8 && Math.abs(real / drawn - 1) > 0.04) add('fix', 'pictures', 'picture is stretched', img);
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
  }

  // ---- 8. A picture for a post: exact size, nothing under the app's own buttons, readable on a phone, even margins
  if (o.canvas) {
    const { size, safe, each } = o.canvas;
    const pages = each ? [...document.querySelectorAll(each)] : [null];
    if (!pages.length) add('fix', 'size', `nothing on the page matches ${each}`);
    const [W, H] = size;
    pages.forEach((page, index) => {
      const at = page ? box(page) : { left: 0, top: 0, right: W, bottom: H, width: W, height: H };
      const tag = page && pages.length > 1 ? `page ${index + 1}: ` : '';
      if (Math.abs(at.width - W) > 0.6 || Math.abs(at.height - H) > 0.6)
        add('fix', 'size', `${tag}${Math.round(at.width)} x ${Math.round(at.height)}px instead of ${W} x ${H}px`);
      if (!page && ![document.body, document.documentElement].some((el) => ['hidden', 'clip'].includes(css(el).overflowY)) && document.scrollingElement.scrollHeight > H + 1) add('fix', 'size', `the content is ${document.scrollingElement.scrollHeight - H}px taller than the picture`);
      const inside = page ? all.filter((el) => page.contains(el) && el !== page) : all.filter((el) => el !== document.body);
      const ink = [];
      let words = 0;
      for (const el of inside) {
        if (texts.includes(el)) {
          const range = document.createRange();
          const rects = [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).flatMap((n) => (range.selectNodeContents(n), [...range.getClientRects()]));
          if (!rects.length) continue;
          const t = { left: Math.min(...rects.map((r) => r.left)), top: Math.min(...rects.map((r) => r.top)), right: Math.max(...rects.map((r) => r.right)), bottom: Math.max(...rects.map((r) => r.bottom)) };
          // A text block ends where its box ends, not at its longest line.
          const own = box(el);
          const block = css(el).display !== 'inline' && own.left > at.left + 2 && own.right < at.right - 2;
          ink.push(boxy(el) ? own : block ? { ...t, left: own.left, right: own.right } : t);
          if (el.closest('[aria-hidden=true]')) continue;
          words += [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').trim().split(/\s+/).length;
          const over = [safe[0] - (t.top - at.top), t.right - at.left - (W - safe[1]), t.bottom - at.top - (H - safe[2]), safe[3] - (t.left - at.left)];
          ['top', 'right', 'bottom', 'left'].forEach((side, i) => over[i] > 1 && add('fix', 'safe zone', `${tag}text is ${Math.round(over[i])}px into the ${side} margin`, el));
          const feed = (px(css(el).fontSize) * 390) / W;
          if (feed < 9) add('fix', 'text size', `${tag}text of ${r1(px(css(el).fontSize))}px is ${r1(feed)}px on a phone: too small`, el);
          else if (feed < 11.5) add('look', 'text size', `${tag}text of ${r1(px(css(el).fontSize))}px is ${r1(feed)}px on a phone: only for side notes`, el);
          const r = rects[0];
          const hit = [0.25, 0.5, 0.75].map((f) => document.elementFromPoint(r.left + (r.right - r.left) * f, (r.top + r.bottom) / 2));
          const lid = hit.find((h) => h && h !== el && !h.contains(el) && !el.contains(h) && (['IMG', 'VIDEO', 'CANVAS'].includes(h.tagName) || rgba(css(h).backgroundColor)[3] > 0.5));
          if (lid) add('fix', 'covered', `${tag}text is covered by ${name(lid)}`, el);
          for (let p = el; p; p = parentOf(p)) {
            if (css(p).backgroundImage !== 'none') { add('look', 'contrast', `${tag}text on a picture or gradient: read it on the small preview`, el); break; }
            if (rgba(css(p).backgroundColor)[3] > 0.99) break;
          }
        } else if (boxy(el) || ['IMG', 'VIDEO', 'CANVAS'].includes(el.tagName)) ink.push(box(el));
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
      if (words > 45) add('look', 'words', `${tag}${words} words: a post is read in two seconds`);
    });
  }

  const screens = document.scrollingElement.scrollHeight / innerHeight;
  if (!o.canvas && screens > 12) add('look', 'length', `the page is ${Math.round(screens)} screens long`);

  const order = { fix: 0, look: 1 };
  return { seen: all.length, findings: [...found.values()].sort((a, b) => order[a.level] - order[b.level] || b.count - a.count) };
}
