// Runs inside the page at the top: a few numbers for what people call "the feel" of a screen.
// The same numbers were taken from pages that people rated highly (references/loved.json), so the two can be compared.
async (picture) => {
  const box = (el) => el.getBoundingClientRect();
  const css = (el) => getComputedStyle(el);
  const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? null;
  const texts = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!n.data.trim() || el.closest('script,style,noscript,template,option') || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right < 1 || r.left > innerWidth || r.bottom + scrollY < 1) continue;
    texts.push({ el, r, words: n.data.trim().split(/\s+/).length, size: Math.round(parseFloat(css(el).fontSize) * 2) / 2, letters: n.data.trim().length });
  }
  const first = texts.filter((t) => t.r.top < innerHeight && t.r.bottom > 0);
  const biggest = [...first].filter((t) => t.words > 1).sort((a, b) => b.size - a.size)[0];
  const title = [...document.querySelectorAll('h1')].find((h) => box(h).height > 10 && box(h).top < innerHeight && h.innerText.trim()) ?? biggest?.el;
  const letters = new Map();
  for (const t of texts) letters.set(t.size, (letters.get(t.size) ?? 0) + t.letters);
  const body = [...letters].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 16;
  const running = texts.filter((t) => t.letters > 90 && t.r.height > t.size * 2.2);
  const strong = [...document.querySelectorAll('a[href],button,[role=button]')].filter((el) => {
    const [s, b] = [css(el), box(el)];
    if (b.top >= innerHeight || b.bottom <= 0 || b.width < 60 || b.height < 28 || b.height > 90 || b.width > innerWidth || !el.innerText.trim() || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
    const [r, g, bl, a = 1] = (s.backgroundColor.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number);
    return /^rgb/.test(s.backgroundColor) && a > 0.8 && Math.min(r, g, bl) < 200;
  });

  // The picture of the first screen: how much of it is calm, and how much of it is strong colour?
  const image = await createImageBitmap(new Blob([Uint8Array.from(atob(picture), (c) => c.charCodeAt(0))], { type: 'image/png' }));
  const [w, h] = [Math.round(innerWidth / 2), Math.round(innerHeight / 2)];
  const ctx = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const side = 10; // 20 px of the page
  let calm = 0;
  let blocks = 0;
  let vivid = 0;
  for (let y = 0; y + side <= h; y += side)
    for (let x = 0; x + side <= w; x += side) {
      let [low, high] = [255, 0];
      for (let j = 0; j < side; j += 1)
        for (let i = 0; i < side; i += 1) {
          const at = ((y + j) * w + x + i) * 4;
          const [r, g, b] = [data[at], data[at + 1], data[at + 2]];
          const grey = 0.3 * r + 0.59 * g + 0.11 * b;
          low = Math.min(low, grey);
          high = Math.max(high, grey);
          if (Math.max(r, g, b) - Math.min(r, g, b) > 90) vivid += 1;
        }
      blocks += 1;
      if (high - low < 10) calm += 1;
    }
  const titleSize = title ? parseFloat(css(title).fontSize) : null;
  return {
    titleSize: titleSize && Math.round(titleSize),
    titleWords: title ? title.innerText.trim().split(/\s+/).length : null,
    titleTimes: titleSize ? Math.round((titleSize / body) * 10) / 10 : null,
    body,
    wordsFirst: first.reduce((sum, t) => sum + t.words, 0),
    buttonsFirst: strong.length,
    sizesFirst: new Set(first.map((t) => t.size)).size,
    lineHeight: middle(running.map((t) => Math.round((parseFloat(css(t.el).lineHeight) / t.size) * 100) / 100).filter(Boolean)),
    lineLetters: middle(running.map((t) => Math.round(t.letters / Math.max(1, Math.round(t.r.height / (parseFloat(css(t.el).lineHeight) || t.size * 1.2)))))),
    calm: Math.round((calm / blocks) * 100),
    vivid: Math.round((vivid / (w * h)) * 100),
    screens: Math.round((document.scrollingElement.scrollHeight / innerHeight) * 10) / 10,
    wordsScreen: Math.round(texts.reduce((sum, t) => sum + t.words, 0) / (document.scrollingElement.scrollHeight / innerHeight)),
  };
}
