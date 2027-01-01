// Runs inside the page: everything a visitor can read, in reading order, with the screen it is on.
() => {
  const line = (text) => text.replace(/\s+/g, ' ').trim();
  const box = (el) => el.getBoundingClientRect();
  const seen = (el) => el.checkVisibility({ visibilityProperty: true }) && box(el).width > 2 && box(el).height > 2 && box(el).right > 0 && box(el).bottom + scrollY > 0;
  const looksPressable = (el) => {
    if (el.matches('button,[role=button],summary')) return true;
    if (!el.matches('a[href]')) return false;
    const s = getComputedStyle(el);
    const filled = !/^rgba\(.*, 0\)$|^transparent$/.test(s.backgroundColor) || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) > 0;
    return filled && parseFloat(s.paddingLeft) >= 8;
  };
  const place = (el) => {
    if (el.closest('main,[role=main]')) return 'main';
    if (el.closest('footer,[role=contentinfo]')) return 'footer';
    const top = el.closest('header,nav,[role=banner],[role=navigation]');
    return top && !top.querySelector('h1') ? 'header' : 'main';
  };
  /** The block a piece of text belongs to: a drawing, a button, or the nearest element that is not inline. */
  const ownerOf = (start) => {
    let drawing = null;
    for (let e = start; e && e !== document.body; e = e.parentElement) if (e.matches('[aria-hidden=true],[role=img],figure svg')) drawing = e;
    if (drawing) return [drawing, 'picture'];
    const press = start.closest('a[href],button,[role=button],summary');
    if (press && looksPressable(press) && !press.querySelector('h1,h2,h3,h4,p') && line(press.innerText).length <= 80) return [press, 'button'];
    let e = start;
    while (e !== document.body && getComputedStyle(e).display.startsWith('inline')) e = e.parentElement;
    const tag = e.closest('h1,h2,h3,h4')?.tagName.toLowerCase();
    return [tag ? e.closest(tag) : e, tag ?? (e.matches('li') ? 'li' : 'text')];
  };
  const own = (href) => {
    try {
      const u = new URL(href, location.href);
      if (u.protocol !== location.protocol || u.host !== location.host) return { out: u.protocol === 'mailto:' ? 'email' : u.host || u.protocol, href: u.href };
      return { to: u.origin === 'null' ? `file://${u.pathname}` : u.origin + u.pathname, here: u.pathname === location.pathname, hash: u.hash };
    } catch {
      return { out: '?' };
    }
  };
  /** What stands with a heading: the largest box that holds no other heading, or else what lies between it and the next heading, and the one thing above it. */
  const SHOWN = 'img,svg,video,canvas,iframe,table,form,input';
  const HEADS = 'h1,h2,h3,h4,h5,h6';
  const besides = (el) => {
    let own = el;
    while (own.parentElement && own.parentElement !== document.body && own.parentElement.querySelectorAll(HEADS).length === 1) own = own.parentElement;
    if (own !== el) return [own];
    const list = [el];
    for (let e = el.nextElementSibling; e && !e.matches(HEADS) && !e.querySelector(HEADS); e = e.nextElementSibling) list.push(e);
    const above = el.previousElementSibling;
    if (above && !above.matches(HEADS) && !above.querySelector(HEADS)) list.push(above);
    return list;
  };
  const blocks = new Map();
  const add = (el, kind, text, link) => {
    let b = blocks.get(el);
    if (!b) blocks.set(el, (b = { kind, zone: place(el), y: Math.max(0, box(el).top + scrollY), parts: [], links: [] }));
    if (text) b.parts.push(text);
    if (link) {
      const where = own(link.getAttribute('href'));
      const label = line(link.innerText || link.getAttribute('aria-label') || '');
      if (!b.links.some((l) => l.label === label && l.to === where.to && l.hash === where.hash)) b.links.push({ ...where, label });
    }
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.nodeType === 3 ? n.parentElement : n;
    if (el.closest('script,style,noscript,template,option')) continue;
    if (n.nodeType === 3) {
      if (!line(n.data) || !seen(el) || el.closest('label')?.querySelector('input,select,textarea')) continue;
      const [owner, kind] = ownerOf(el);
      add(owner, kind, n.data, el.closest('a[href]'));
    } else if (el.matches('img,video,svg[role=img]') && seen(el) && box(el).width >= 80) {
      add(el, 'picture', el.getAttribute('alt') ?? el.getAttribute('aria-label') ?? '(no description)', el.closest('a[href]'));
    } else if (el.matches('input:not([type=hidden]):not([type=submit]),select,textarea') && seen(el)) {
      add(el, 'field', `${line(el.labels?.[0]?.innerText || el.getAttribute('aria-label') || (el.placeholder && `"${el.placeholder}", no label`) || el.name || '(field without a name)')}${el.required ? ' (needed)' : ''}`);
      // Radio buttons of one name are one question.
      blocks.get(el).ask = { name: el.type === 'radio' && el.name ? `radio ${el.name}` : `${blocks.size}`, typed: !el.matches('select,[type=radio],[type=checkbox],[type=range],[type=file]'), needed: el.required, tag: el.tagName, type: el.type, keys: el.inputMode, fill: el.getAttribute('autocomplete') ?? '', called: `${el.name} ${el.id}` };
    }
  }
  // For links to a place inside the page (#form): the first line a visitor reads there.
  const places = {};
  const lines = [];
  for (const [el, { parts, ...b }] of blocks) {
    const text = line(parts.join(' '));
    if (!text) continue;
    for (let e = el; e; e = e.parentElement) if (e.id && !(e.id in places)) places[e.id] = lines.length;
    // A heading that opens something, stands with a picture, or is the label right above a larger heading, says enough by itself.
    const next = el.nextElementSibling;
    if (/^h[1-6]$/.test(b.kind)) b.alone = !el.querySelector('a,button,[aria-expanded]') && !el.closest('a,button,summary,[aria-expanded]') && !(next?.matches(HEADS) && next.tagName < el.tagName) && !besides(el).some((e) => e.matches(SHOWN) || e.querySelector(SHOWN));
    lines.push({ ...b, text, screen: Math.floor(b.y / innerHeight) + 1 });
  }
  return {
    places,
    ids: [...document.querySelectorAll('[id]')].map((e) => e.id),
    title: document.title,
    lang: document.documentElement.lang,
    lines,
    screens: Math.ceil(document.scrollingElement.scrollHeight / innerHeight),
    closed: document.querySelectorAll('details:not([open])').length,
  };
}
