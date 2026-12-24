import { formatCount } from './countup';

const COUNT_MS = 1200;

function runCountUp(el: HTMLElement): void {
  const from = Number(el.dataset.from ?? 0);
  const to = Number(el.dataset.to ?? 0);
  const decimals = Number(el.dataset.decimals ?? 0);
  const suffix = el.dataset.suffix ?? '';
  el.textContent = formatCount(from, to, 0, decimals) + suffix;
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / COUNT_MS);
    el.textContent = formatCount(from, to, t, decimals) + suffix;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function revealAll(root: ParentNode): void {
  root.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-revealed'));
}

export function initInView(root: ParentNode = document): void {
  document.documentElement.setAttribute('data-inview', '');
  try {
    setup(root);
  } catch {
    revealAll(root);
  }
}

function setup(root: ParentNode): void {
  if (typeof IntersectionObserver === 'undefined') {
    revealAll(root);
    return;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // [data-play]: toggle is-playing while >=25% visible and the tab is visible.
  const visible = new Set<Element>();
  const play = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const on = e.isIntersecting && e.intersectionRatio >= 0.25;
        if (on) visible.add(e.target);
        else visible.delete(e.target);
        e.target.classList.toggle('is-playing', on && !document.hidden);
      }
    },
    { threshold: 0.25 },
  );
  root.querySelectorAll('[data-play]').forEach((el) => play.observe(el));
  document.addEventListener('visibilitychange', () => {
    visible.forEach((el) => el.classList.toggle('is-playing', !document.hidden));
  });

  // [data-reveal] and [data-countup]: fire once.
  const once = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        once.unobserve(el);
        if (el.hasAttribute('data-reveal')) {
          el.classList.add('is-revealed');
          if (!reduced) el.querySelectorAll<HTMLElement>('[data-countup]').forEach(runCountUp);
        }
        if (el.hasAttribute('data-countup') && !reduced) runCountUp(el);
      }
    },
    { threshold: 0, rootMargin: '0px 0px -10% 0px' },
  );
  root.querySelectorAll('[data-reveal], [data-countup]').forEach((el) => {
    if (el.hasAttribute('data-countup') && el.closest('[data-reveal]')) return;
    once.observe(el);
  });

  // Nav spy: aria-current on the link whose section crosses the upper band of the viewport.
  const links = new Map<string, Element>();
  root.querySelectorAll('nav a[href^="#"]').forEach((a) => {
    const id = a.getAttribute('href')!.slice(1);
    if (id) links.set(id, a);
  });
  const targets = [...links.keys()]
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => !!el);
  if (targets.length) {
    let queued = false;
    const update = () => {
      queued = false;
      const line = window.innerHeight * 0.35;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current = '';
      for (const s of targets) if (s.getBoundingClientRect().top <= line) current = s.id;
      if (atBottom) current = targets[targets.length - 1].id;
      links.forEach((a, id) => {
        if (id === current) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    const onScroll = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    update();
  }
}
