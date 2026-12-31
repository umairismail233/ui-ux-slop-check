// Runs inside the page: which words can be read now, which are there but invisible, and what moves by itself.
// measure.mjs runs it with movement allowed, and once more with the page's scripts switched off.
() => {
  const css = (el) => getComputedStyle(el);
  const say = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : ''} "${(el.innerText ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const faint = (el) => {
    let alpha = 1;
    for (let e = el; e; e = e.parentElement) alpha *= parseFloat(css(e).opacity);
    const box = el.getBoundingClientRect();
    return alpha < 0.1 || css(el).visibility === 'hidden' || (css(el).clipPath !== 'none' && /inset\((100%|.* 100%)/.test(css(el).clipPath)) || box.right < 1 || box.left > innerWidth;
  };
  const read = [];
  const hidden = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    const text = n.data.trim().replace(/\s+/g, ' ');
    if (text.length < 3 || el.closest('script,style,noscript,template,option,svg,dialog:not([open]),[aria-hidden=true],[hidden],[role=tooltip],[role=menu]')) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 3 || box.height < 3) continue;
    (faint(el) ? hidden : read).push({ text: text.slice(0, 60), name: say(el), below: box.top > innerHeight });
  }
  const LAYOUT = ['width', 'height', 'top', 'left', 'right', 'bottom', 'margin', 'marginTop', 'marginLeft', 'padding', 'fontSize'];
  const moving = [];
  const costly = [];
  for (const a of document.getAnimations()) {
    const el = a.effect?.target;
    if (!el?.isConnected || a.playState !== 'running') continue;
    const box = el.getBoundingClientRect();
    const frames = a.effect.getKeyframes();
    if (frames.some((f) => LAYOUT.some((p) => p in f))) costly.push(say(el));
    if (a.effect.getComputedTiming().iterations === Infinity && box.width * box.height > 900 && box.bottom > 0 && box.top < innerHeight && css(el).visibility !== 'hidden') moving.push(say(el));
  }
  for (const v of document.querySelectorAll('video')) if (!v.paused && v.getBoundingClientRect().top < innerHeight) moving.push(say(v));
  return { read, hidden, moving, costly, letters: document.body.innerText.length };
}
