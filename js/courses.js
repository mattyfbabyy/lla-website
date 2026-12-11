// ============================================================
//  Courses page motion: the gold line draws through the three phases and
//  each number fills as the line reaches it (same effect as "The Model" on
//  the homepage). Loaded after gsap and ScrollTrigger.
//  The page is complete without this file: if a library fails to load, or the
//  visitor prefers reduced motion, the roadmap simply sits still.
// ============================================================
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap || !window.ScrollTrigger) return;
  if (!document.querySelector('.roadmap') || !document.querySelector('.rm-line')) return;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px)', () => {
    const phases = { trigger: '.roadmap', start: 'top 78%', end: 'top 38%', scrub: 0.6 };
    gsap.fromTo('.rm-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: phases });
    gsap.to('.rm-no i', { opacity: 1, duration: 0.2, stagger: 0.4, ease: 'none', scrollTrigger: { ...phases } });
  });

  mm.add('(max-width: 900px)', () => {
    const phases = { trigger: '.roadmap', start: 'top 72%', end: 'bottom 62%', scrub: 0.5 };
    gsap.fromTo('.rm-line', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: phases });
    gsap.to('.rm-no i', { opacity: 1, duration: 0.2, stagger: 0.4, ease: 'none', scrollTrigger: { ...phases } });
  });
})();
