// ============================================================
//  Course page motion (course-1 to course-9). Loaded after gsap and ScrollTrigger.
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

  // Hero: the course box drifts up a little as the page scrolls away.
  if ($('.cx-box')) {
    gsap.to('.cx-box', { yPercent: -9, ease: 'none', scrollTrigger: { trigger: '.cx-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
  }

  // Who it is for: the three statements light up one after another.
  const who = $$('.cx-who-list li');
  if (who.length) {
    gsap.set(who, { opacity: 0.28 });
    gsap.to(who, { opacity: 1, duration: 0.4, stagger: 0.4, ease: 'none', scrollTrigger: { trigger: '.cx-who-list', start: 'top 80%', end: 'bottom 58%', scrub: 0.4 } });
  }

  // Curriculum: the gold line draws down and each module number fills as the line reaches it.
  const mods = $('.cx-mods');
  const line = $('.cx-mod-line');
  if (mods && line) {
    const build = () => {
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: mods, start: 'top 72%', end: 'bottom 62%', scrub: 0.5 } });
      tl.fromTo(line, { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);
      const h = Math.max(1, mods.offsetHeight - 22);
      $$('.cx-mod', mods).forEach(li => {
        const fill = $('.cx-tick i', li);
        if (fill) tl.fromTo(fill, { opacity: 0 }, { opacity: 1, duration: 0.03 }, Math.min(0.97, li.offsetTop / h));
      });
      return tl;
    };
    // Rebuilt when the layout changes between phone and desktop, so the fill points stay on the numbers.
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', build);
    mm.add('(max-width: 900px)', build);
  }

  // Toolkit: the tool count runs up as the band arrives, then the tools come in.
  const num = $('.cx-kit-num');
  if (num) {
    const to = parseFloat(num.dataset.to) || 0;
    const count = { v: 0 };
    const show = () => { num.textContent = Math.round(count.v); };
    gsap.fromTo(count, { v: 0 }, { v: to, ease: 'power1.out', onUpdate: show, scrollTrigger: { trigger: '.cx-kit', start: 'top 85%', end: 'top 42%', scrub: 0.5 } });
    ScrollTrigger.addEventListener('refresh', show);
  }
  const tools = $$('.cx-tools li');
  if (tools.length) {
    gsap.from(tools, { opacity: 0, y: 14, duration: 0.5, stagger: 0.05, ease: 'power2.out', scrollTrigger: { trigger: '.cx-tools', start: 'top 86%' } });
  }
})();
