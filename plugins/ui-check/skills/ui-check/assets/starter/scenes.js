// The scripts for scenes.css. No library. Without this file the page shows everything, standing still.
document.documentElement.classList.add('js');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

// moment: starts when the marked place is really in view, runs once.
for (const cell of document.querySelectorAll('[data-then]')) {
  if (still) break;
  const watch = new IntersectionObserver(async ([seen]) => {
    if (!seen.isIntersecting) return;
    watch.disconnect();
    const steps = cell.dataset.then.split('|');
    for (const [i, word] of steps.entries()) {
      await pause(i ? 1100 : 1800);
      cell.textContent = word;
      if (i === steps.length - 1) cell.className = 'on lit';
    }
  }, { threshold: 1, rootMargin: '0px 0px -10% 0px' });
  watch.observe(cell);
}

// story: the words nearest to the middle of the screen decide which picture is on.
for (const story of document.querySelectorAll('.story')) {
  const beats = [...story.children];
  const show = () => {
    const middle = innerHeight / 2;
    const far = beats.map((b) => { const r = b.querySelector('.say').getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - middle); });
    const at = far.indexOf(Math.min(...far));
    beats.forEach((b, i) => b.classList.toggle('now', i === at));
    story.dataset.beat = at + 1;
  };
  show();
  addEventListener('scroll', () => requestAnimationFrame(show), { passive: true });
  addEventListener('resize', show);
}

for (const box of document.querySelectorAll('.compare')) box.querySelector('input').addEventListener('input', (e) => box.style.setProperty('--at', `${e.target.value}%`));
