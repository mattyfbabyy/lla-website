// ============================================================
//  Homepage motion (home only). Loaded after gsap, ScrollTrigger and lenis.
//  The page is complete without this file: if a library fails to load, or the
//  visitor prefers reduced motion, everything simply sits still.
//  Only transform, opacity and clip-path are animated.
// ============================================================
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  // ---- The Path carousel (phone). Works without any motion library. ----
  const rail = $('#hxRail');
  const steps = rail ? $$('.hx-step', rail) : [];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rail && steps.length) {
    const prev = $('#hxPrev'), next = $('#hxNext'), pos = $('#hxPos');
    const middle = el => el.offsetLeft + el.offsetWidth / 2;
    const current = () => {
      const x = rail.scrollLeft + rail.clientWidth / 2;
      return steps.reduce((best, el, i) => Math.abs(middle(el) - x) < Math.abs(middle(steps[best]) - x) ? i : best, 0);
    };
    const go = i => steps[Math.max(0, Math.min(steps.length - 1, i))].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', inline: 'start', block: 'nearest' });
    const sync = () => {
      const i = current();
      pos.textContent = `0${i + 1} / 0${steps.length}`;
      prev.disabled = i === 0;
      next.disabled = i === steps.length - 1;
    };
    prev.addEventListener('click', () => go(current() - 1));
    next.addEventListener('click', () => go(current() + 1));
    rail.addEventListener('scroll', sync, { passive: true });
    rail.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
    });
    sync();
  }

  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  // The site nav is sticky, so pinned sections sit below it.
  // Measure the bar itself, not the whole <nav>, so an open phone menu does not change it.
  const navBar = $('.nav-inner');
  const navH = () => (navBar ? navBar.offsetHeight + 1 : 0);
  const setNavVar = () => document.documentElement.style.setProperty('--nav-h', navH() + 'px');
  setNavVar();
  addEventListener('resize', setNavVar);

  // ---- Smooth scroll: inertial on wheel and trackpad, native on touch. ----
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.085 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // ---- The 90% band: split the paragraph into words so they can light up. ----
  const body = $('.hx-band-body');
  const band = $('.hx-band-pin');
  const countEl = $('.hx-count');
  const countTo = countEl ? parseFloat(countEl.dataset.to) || 0 : 0;
  const count = { v: 0 };
  const showCount = () => { if (countEl) countEl.textContent = Math.round(count.v); };
  let words = [];
  if (body) {
    body.innerHTML = body.textContent.trim().split(/\s+/).map(w => `<span class="hx-w">${w}</span>`).join(' ');
    words = $$('.hx-w', body);
    gsap.set(words, { opacity: 0.2 });
  }
  ScrollTrigger.addEventListener('refresh', showCount);

  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px)', () => {
    // Hero pins while the arch opens into a full-height panel.
    gsap.timeline({
      defaults: { ease: 'none', duration: 1 },
      scrollTrigger: { trigger: '.hx-hero-pin', start: () => `top ${navH()}px`, end: '+=75%', pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true },
    })
      .fromTo('.hx-shot-clip', { clipPath: 'inset(8% 13% 8% 17% round 300px 300px 24px 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)' }, 0)
      .fromTo('.hx-shot-img', { scale: 1.1 }, { scale: 1 }, 0);

    // The number counts while the band arrives, then the band pins and the words light.
    gsap.fromTo(count, { v: 0 }, { v: countTo, ease: 'power1.out', onUpdate: showCount, scrollTrigger: { trigger: band, start: 'top 78%', end: () => `top ${navH() + 40}px`, scrub: 0.5, invalidateOnRefresh: true } });
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: band, start: () => `top ${navH()}px`, end: '+=120%', pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true },
    }).to(words, { opacity: 1, duration: 0.4, stagger: 0.1 }, 0.3);

    const reasons = { trigger: '.hx-reasons', start: 'top 78%', end: 'top 38%', scrub: 0.6 };
    gsap.fromTo('.hx-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: reasons });
    gsap.to('.hx-tick i', { opacity: 1, duration: 0.2, stagger: 0.4, ease: 'none', scrollTrigger: { ...reasons } });
  });

  mm.add('(max-width: 900px)', () => {
    // Phone and tablet: nothing pins. Each effect plays as its section passes.
    gsap.timeline({
      defaults: { ease: 'none', duration: 1 },
      scrollTrigger: { trigger: '.hx-hero-pin', start: () => `top ${navH()}px`, end: () => '+=' + $('.hx-shot').offsetHeight * 1.1, scrub: 0.5, invalidateOnRefresh: true },
    })
      .fromTo('.hx-shot-clip', { clipPath: 'inset(0px 20px 0px 20px round 300px 300px 24px 24px)' }, { clipPath: 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)' }, 0)
      .fromTo('.hx-shot-img', { scale: 1.08, yPercent: 0 }, { scale: 1.2, yPercent: 4 }, 0);
    gsap.fromTo(count, { v: 0 }, { v: countTo, ease: 'power2.out', onUpdate: showCount, scrollTrigger: { trigger: '.hx-big', start: 'top 88%', end: 'top 34%', scrub: 0.5 } });
    gsap.to(words, { opacity: 1, duration: 0.4, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: body, start: 'top 80%', end: 'bottom 58%', scrub: 0.4 } });
    const reasons = { trigger: '.hx-reasons', start: 'top 72%', end: 'bottom 62%', scrub: 0.5 };
    gsap.fromTo('.hx-line', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: reasons });
    gsap.to('.hx-tick i', { opacity: 1, duration: 0.2, stagger: 0.4, ease: 'none', scrollTrigger: { ...reasons } });
  });

  // ---- Marquee: drifts on its own, picks up scroll speed and direction. ----
  const track = $('.hx-marquee-track');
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

  if (!fine) return;

  // ---- Desktop only from here: pointer parallax, warm glow, tilt, cursor, magnetic buttons. ----
  const parX = gsap.quickTo('.hx-shot-par', 'x', { duration: 1.1, ease: 'power3' });
  const parY = gsap.quickTo('.hx-shot-par', 'y', { duration: 1.1, ease: 'power3' });
  const glows = $$('.hx-glow').map(el => ({
    box: el.parentElement,
    x: gsap.quickTo(el, 'x', { duration: 1.3, ease: 'power3' }),
    y: gsap.quickTo(el, 'y', { duration: 1.3, ease: 'power3' }),
  }));

  const cursor = $('.hx-cursor');
  const disc = $('.hx-cursor-disc');
  const label = $('.hx-cursor-label');
  const cx = gsap.quickTo(cursor, 'x', { duration: 0.32, ease: 'power3' });
  const cy = gsap.quickTo(cursor, 'y', { duration: 0.32, ease: 'power3' });
  let shown = false, over = null;

  addEventListener('mousemove', e => {
    if (!shown) {
      shown = true;
      gsap.set(cursor, { x: e.clientX, y: e.clientY });
      cursor.classList.add('on');
      document.documentElement.classList.add('hx-has-cursor');
    }
    cx(e.clientX); cy(e.clientY);
    cursor.classList.toggle('on-dark', !!(e.target.closest && e.target.closest('.hx-band, .hx-final, footer')));
    parX((e.clientX / innerWidth - 0.5) * -22);
    parY((e.clientY / innerHeight - 0.5) * -16);
    glows.forEach(g => {
      const r = g.box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      g.x(e.clientX - r.left); g.y(e.clientY - r.top);
    });
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => cursor.classList.remove('on'));
  document.documentElement.addEventListener('mouseenter', () => shown && cursor.classList.add('on'));

  // Links and buttons get a lens. Anything with data-cursor="Word" gets a labelled disc.
  document.addEventListener('mouseover', e => {
    const el = e.target.closest ? e.target.closest('[data-cursor], a, button') : null;
    if (el === over) return;
    over = el;
    const word = el && el.dataset.cursor;
    const lens = !!el && !word;
    cursor.classList.toggle('labelled', !!word);
    cursor.classList.toggle('lens', lens);
    label.textContent = word || '';
    gsap.to(disc, { scale: word ? 1 : lens ? 0.5 : 0.12, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
    gsap.to(label, { opacity: word ? 1 : 0, duration: word ? 0.25 : 0.12, delay: word ? 0.08 : 0, overwrite: 'auto' });
  });

  $$('.hx-mag').forEach(el => {
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - (r.left + r.width / 2)) * 0.28, y: (e.clientY - (r.top + r.height / 2)) * 0.28, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
    });
    el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' }));
  });

  // The three step cards tilt toward the pointer.
  steps.forEach(el => {
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(el, { rotationY: px * 7, rotationX: py * -6, y: -6, transformPerspective: 1200, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
    });
    el.addEventListener('mouseleave', () => gsap.to(el, { rotationY: 0, rotationX: 0, y: 0, duration: 0.9, ease: 'power3.out', overwrite: 'auto' }));
  });
})();
