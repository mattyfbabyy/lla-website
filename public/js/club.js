// ============================================================
//  Club page motion (club.html), also used by the Courses page and the
//  Free E-Book page, which wear the Club's look. Loaded after gsap and ScrollTrigger.
//  The page is complete without this file: if a library fails to load, or the
//  visitor prefers reduced motion, everything simply sits still.
//  Only transform and opacity are animated.
// ============================================================
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap || !window.ScrollTrigger) return;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  // Hero: the Club image settles from a slight zoom as the page scrolls.
  if ($('.kx-shot img')) {
    gsap.fromTo('.kx-shot img', { scale: 1.08 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.kx-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
  }

  // Moving strip: drifts on its own, picks up scroll speed and direction.
  const track = $('.kx-marquee-track');
  if (track) {
    const setX = gsap.quickSetter(track, 'x', 'px');
    let loop = track.scrollWidth / 2, x = 0, dir = -1, speed = 0, lastY = scrollY, seen = true;
    gsap.ticker.add((_t, delta) => {
      const y = scrollY, moved = y - lastY;
      lastY = y;
      if (!seen || !loop) return;
      if (moved) dir = moved > 0 ? -1 : 1;
      speed += (Math.abs(moved) - speed) * 0.1;
      x = gsap.utils.wrap(-loop, 0, x + dir * (0.038 * Math.min(delta, 50) + speed * 0.7));
      setX(x);
    });
    new ResizeObserver(() => { loop = track.scrollWidth / 2; }).observe(track);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: '100px' }).observe(track.parentElement);
  }

  // What you get: the gold line draws down and each number fills as the line reaches it.
  // The Courses page has one of these lists per phase, so every list on the page gets its own line.
  $$('.kx-vals-wrap').forEach(wrap => {
    const vals = $('.kx-vals', wrap);
    const line = $('.kx-val-line', wrap);
    if (!vals || !line) return;
    const build = () => {
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: vals, start: 'top 72%', end: 'bottom 62%', scrub: 0.5 } });
      tl.fromTo(line, { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);
      const h = Math.max(1, vals.offsetHeight - 22);
      $$('.kx-val', vals).forEach(li => {
        const fill = $('.kx-tick i', li);
        if (fill) tl.fromTo(fill, { opacity: 0 }, { opacity: 1, duration: 0.03 }, Math.min(0.97, li.offsetTop / h));
      });
      return tl;
    };
    // Rebuilt when the layout changes between phone and desktop, so the fill points stay on the numbers.
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', build);
    mm.add('(max-width: 900px)', build);
  });

  // Who it is for (Club) and what you'll learn (E-Book): the statements light up one after another.
  const yes = $$('.kx-list.yes li');
  if (yes.length) {
    gsap.set(yes, { opacity: 0.28 });
    gsap.to(yes, { opacity: 1, duration: 0.4, stagger: 0.4, ease: 'none', scrollTrigger: { trigger: '.kx-list.yes', start: 'top 80%', end: 'bottom 58%', scrub: 0.4 } });
  }

  // The math: the closing line lights word by word.
  const close = $('.kx-math-close');
  if (close) {
    // Wrap each word in a span, keeping any <strong> in place.
    const wrap = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'kx-w';
            s.textContent = part;
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      });
    };
    wrap(close);
    const words = $$('.kx-w', close);
    gsap.set(words, { opacity: 0.22 });
    gsap.to(words, { opacity: 1, duration: 0.4, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: close, start: 'top 82%', end: 'bottom 55%', scrub: 0.4 } });
  }
})();
