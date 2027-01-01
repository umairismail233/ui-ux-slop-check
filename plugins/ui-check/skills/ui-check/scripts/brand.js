// Runs inside the page: what does it have that belongs to this company alone? measure.mjs --brand judges it.
async () => {
  const css = (el) => getComputedStyle(el);
  const box = (el) => el.getBoundingClientRect();
  const seen = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && box(el).width > 0 && box(el).height > 0;
  // Every CSS colour, oklch and lab included, as red, green, blue and alpha.
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgb = (value) => {
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = '#0000';
    pen.fillStyle = value;
    pen.fillRect(0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data];
  };
  const strong = ([r, g, b, a]) => a > 200 && Math.max(r, g, b) - Math.min(r, g, b) > 50;
  const hex = ([r, g, b]) => `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;

  // The mark: a drawing or picture in the head of the page, at its start or in the middle, often the way home.
  const all = [...document.body.querySelectorAll('*')].filter(seen);
  const head = all.filter((el) => box(el).top >= -5 && box(el).top < (el.closest('header,[role=banner]') ? 600 : 170) && box(el).height < 170); // a cookie notice may push the header down
  const isLogo = (el) => /logo|brand|wordmark/i.test(`${el.className?.baseVal ?? el.className} ${el.id} ${el.getAttribute('alt') ?? ''} ${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('src') ?? ''}`);
  const home = (el) => {
    const a = el.closest('a[href]');
    if (!a) return false;
    try {
      const to = new URL(a.href, location.href);
      return to.host === location.host && (to.pathname === location.pathname || /^\/([a-z]{2}(-[a-z]{2})?\/?)?$/i.test(to.pathname));
    } catch {
      return false;
    }
  };
  const near = (el) => isLogo(el) || (el.parentElement && isLogo(el.parentElement)) || (el.closest('a') && isLogo(el.closest('a')));
  // A drawing in one piece with the name that also stands in the title.
  const besideName = (el) => {
    const beside = el.parentElement?.textContent.trim().toLowerCase() ?? '';
    return beside.length > 1 && beside.length < 30 && document.title.toLowerCase().split(/\s*[:|,–—·-]\s+/).includes(beside);
  };
  const drawn = head.filter((el) => {
    const b = box(el);
    if (b.width < 12 || b.height < 12 || b.width > 420) return false;
    const art = el.matches('svg,img,picture,canvas') || /url\(/.test(css(el).backgroundImage) || /url\(/.test(css(el).maskImage ?? '');
    return art && !el.closest('button') && (near(el) || home(el) || besideName(el));
  });
  const name = head.find((el) => !el.children.length && el.textContent.trim().length > 1 && el.textContent.trim().length < 30 && box(el).left < innerWidth * 0.5);

  // The colour: on buttons, links and large planes, weighed by the number of places and not by size.
  const uses = new Map();
  const put = (value, job) => {
    const c = rgb(value);
    if (!strong(c)) return;
    const key = hex(c);
    uses.set(key, (uses.get(key) ?? new Set()).add(job));
  };
  for (const el of all.slice(0, 4000)) {
    const s = css(el);
    const b = box(el);
    const press = el.matches('button,[role=button],a[href]');
    if (press) put(s.backgroundColor, `button ${Math.round(b.top)}`);
    if (press && el.textContent.trim()) put(s.color, 'link');
    if (b.width * b.height > innerWidth * 100) put(s.backgroundColor, `plane ${Math.round(b.top)}`);
    if (el.matches('h1,h2,h3,h1 *,h2 *')) put(s.color, 'heading');
    if (el.matches('svg,svg *')) { if (s.fill !== 'none' && !/url/.test(s.fill)) put(s.fill, 'drawing'); }
    if (/gradient/.test(s.backgroundImage)) for (const c of s.backgroundImage.match(/(rgba?|oklch|lab|oklab|hsla?|color)\([^()]+\)/g) ?? []) put(c, 'gradient');
  }
  const colours = [...uses].map(([colour, jobs]) => ({ colour, jobs: jobs.size })).sort((a, b) => b.jobs - a.jobs).slice(0, 6);

  // The typeface that is really drawn in the largest words of the first screens.
  const words = all.filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim().length > 2) && box(el).top < innerHeight * 2);
  const large = words.sort((a, b) => parseFloat(css(b).fontSize) - parseFloat(css(a).fontSize))[0];
  const loaded = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')));
  const family = (large ? css(large).fontFamily : '').split(',').map((f) => f.trim().replace(/["']/g, ''));

  // What travels with the page: the icon in the tab, the picture when it is shared.
  const icon = document.querySelector('link[rel~=icon],link[rel=apple-touch-icon],link[rel=mask-icon]')?.getAttribute('href') ?? '';
  let share = document.querySelector('meta[property="og:image"],meta[name="twitter:image"]')?.content ?? '';
  if (/^\s*$/.test(share)) share = '';
  // Drawings and pictures of the page's own, larger than an icon.
  const pictures = all.filter((el) => el.matches('img,video,svg,canvas') && box(el).width > 160 && box(el).height > 100).length;
  // The large plane of our own starter base, as it comes out of the box: many pages have it.
  const base = [...document.querySelectorAll('[data-look],.stage')].map((el) => css(el).getPropertyValue('--stage').trim()).filter(Boolean).map((stage) => ({ stage: hex(rgb(stage)) }))[0] ?? null;
  return {
    base,
    title: document.title,
    mark: drawn.length ? 'drawn' : '',
    name: name?.textContent.trim() ?? '',
    nameFont: name ? css(name).fontFamily.split(',')[0].replace(/["']/g, '').trim() : '',
    colours,
    font: family[0] ?? '',
    fontLoaded: loaded.has(family[0]),
    icon: icon.startsWith('data:') ? 'data:' : icon,
    share,
    pictures,
    text: document.body.innerText.slice(0, 20000),
  };
}
