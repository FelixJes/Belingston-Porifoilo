/* Smooth scroll (Lenis) and scroll-driven animation (GSAP).
   Content is only hidden while <html> has the `motion` class, so without
   JavaScript, or with reduced motion, the page is simply static. */
(function () {
  const root = document.documentElement;
  const scene = window.scene;

  if (!root.classList.contains('motion') || !window.gsap || !window.ScrollTrigger || !window.SplitText || !window.Lenis) {
    root.classList.remove('motion');
    if (scene) scene.freeze();
    return;
  }
  clearTimeout(window.motionFailsafe);
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => gsap.utils.toArray(s, el);
  const EASE = 'power3.out';

  /* ── Smooth scroll ─────────────────────────────────────────────── */
  const lenis = window.lenis = new Lenis({ lerp: .12, wheelMultiplier: .9, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    lenis.start();
    lenis.scrollTo(target, { duration: 1.5, easing: t => 1 - Math.pow(1 - t, 4) });
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ── Loader, then hero entrance ────────────────────────────────── */
  const loader = $('#loader');
  const heroWords = new SplitText('.hero-word', { type: 'chars', aria: 'none', charsClass: 'hw' });

  function entrance(fast) {
    const tl = gsap.timeline({ onComplete: () => lenis.start() });
    tl.to(scene.state, { intro: 1, duration: fast ? .01 : 1.7, ease: 'power4.inOut' }, 0)
      .to(scene.state, { power: 1, duration: fast ? .6 : 1.3, ease: 'power2.inOut' }, fast ? 0 : .25)
      .add(() => lenis.start(), fast ? 0 : 1)
      .fromTo('header', { yPercent: -100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, ease: EASE, clearProps: 'all' }, fast ? 0 : 1.1)
      .fromTo(heroWords.chars, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .85, stagger: .018, ease: EASE }, fast ? 0 : 1.15)
      .fromTo('.hero-foot', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.1, ease: EASE }, fast ? .1 : 1.5);
  }

  function load() {
    const count = { v: 0 };
    const num = $('#loaderCount');
    const show = () => { num.textContent = Math.round(count.v); };
    lenis.stop();
    const fonts = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]);
    gsap.to(count, { v: 82, duration: 1, ease: 'power2.out', onUpdate: show, onComplete: () => fonts.then(() => {
      gsap.to(count, { v: 100, duration: .4, ease: 'power2.in', onUpdate: show, onComplete: () => {
        gsap.to(loader, { autoAlpha: 0, duration: .5, ease: 'power2.out', onComplete: () => loader.remove() });
        entrance(false);
      } });
    }) });
  }

  scene.start();
  // Reloading mid-page or opening a #link should not replay the intro.
  if (location.hash || window.scrollY > window.innerHeight * .4) { loader.remove(); entrance(true); }
  else load();

  /* ── Scene follows the scroll ──────────────────────────────────── */
  gsap.to(scene.state, { hero: 1, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 35%', scrub: true } });
  gsap.to(scene.state, { page: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
  gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 60%', scrub: true } })
    .fromTo('.hero-words', { y: 0, opacity: 1 }, { y: -110, opacity: 0, ease: 'none', duration: 1 }, 0)
    .fromTo('.hero-foot-wrap', { opacity: 1 }, { opacity: 0, ease: 'none', duration: .4 }, 0);

  /* ── Text ──────────────────────────────────────────────────────── */
  const ready = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]);
  ready.then(() => {
    // Headings rise out of a mask, line by line
    $$('.section-title').forEach(el => SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'ln', aria: 'none', autoSplit: true,
      onSplit: self => gsap.from(self.lines, {
        yPercent: 115, duration: 1.2, stagger: .09, ease: EASE,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      })
    }));

    // Statements light up word by word as they are scrolled through
    $$('.statement').forEach(el => {
      const split = new SplitText(el, { type: 'words', aria: 'none' });
      gsap.fromTo(split.words, { opacity: .16 }, {
        opacity: 1, stagger: .1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: true }
      });
    });
    ScrollTrigger.refresh();
  });

  /* ── Blocks ────────────────────────────────────────────────────── */
  const blocks = $$('.reveal');
  gsap.set(blocks, { y: 56 });
  ScrollTrigger.batch(blocks, {
    start: 'top 90%', once: true,
    onEnter: els => els.forEach((el, i) => {
      gsap.to(el, {
        y: 0, opacity: 1, duration: 1.1, delay: i * .08, ease: EASE,
        // Hand transforms back to the CSS hover transitions
        onComplete: () => { el.classList.add('is-in'); gsap.set(el, { clearProps: 'transform,opacity' }); }
      });
      const bar = $('.skill-bar-fill', el);
      if (bar) gsap.from(bar, { scaleX: 0, transformOrigin: 'left', duration: 1.5, delay: .25 + i * .08, ease: EASE });
    })
  });

  $$('.divider').forEach(el => gsap.from(el, {
    scaleX: 0, transformOrigin: 'left', ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 55%', scrub: true }
  }));

  gsap.fromTo('.timeline', { '--line': 0 }, {
    '--line': 1, ease: 'none',
    scrollTrigger: { trigger: '.timeline', start: 'top 75%', end: 'bottom 60%', scrub: true }
  });

  $$('.stat-num').forEach(el => {
    const end = parseInt(el.textContent, 10), suffix = el.textContent.replace(/\d/g, ''), n = { v: 0 };
    gsap.to(n, {
      v: end, duration: 1.4, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(n.v) + suffix; },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });

  /* ── Depth and pointer, on screens that suit them ──────────────── */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 961px)', () => {
    gsap.fromTo('.hero-photo-wrap', { '--drift': '50px' }, {
      '--drift': '-50px', ease: 'none',
      scrollTrigger: { trigger: '#intro', start: 'top bottom', end: 'bottom top', scrub: true }
    });
    // The two project columns travel at different speeds
    let column = 0;
    $$('.project-card').forEach(card => {
      if (card.classList.contains('achievement-card')) { column = 0; return; }
      const d = column++ % 2 ? 34 : -10;
      gsap.fromTo(card, { '--drift': d + 'px' }, {
        '--drift': -d + 'px', ease: 'none',
        scrollTrigger: { trigger: card.parentNode, start: () => 'top+=' + card.offsetTop + ' bottom', end: () => '+=' + (window.innerHeight + card.offsetHeight), scrub: true, invalidateOnRefresh: true }
      });
    });
  });

  mm.add('(hover: hover) and (pointer: fine)', () => {
    const dot = $('#cursor');
    const x = gsap.quickTo(dot, 'x', { duration: .35, ease: EASE });
    const y = gsap.quickTo(dot, 'y', { duration: .35, ease: EASE });
    let seen = false;
    const move = e => {
      if (!seen) { seen = true; gsap.set(dot, { x: e.clientX, y: e.clientY, opacity: 1 }); }
      x(e.clientX); y(e.clientY);
      dot.classList.toggle('on-link', !!e.target.closest('a, button'));
      dot.classList.toggle('on-field', !!e.target.closest('input, textarea'));
      if (window.scrollY < window.innerHeight) heroWords.chars.forEach(c => {
        const r = c.getBoundingClientRect();
        const d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
        c.style.color = d < 110 ? `rgba(255,255,255,${(.62 + .38 * (1 - d / 110)).toFixed(2)})` : '';
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  });

  /* ── Header: away when reading down, back when scrolling up ────── */
  const header = $('header');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => {
      header.classList.toggle('is-solid', self.scroll() > window.innerHeight * .9);
      header.classList.toggle('is-away', self.direction === 1 && self.scroll() > window.innerHeight * 1.2);
    }
  });
  header.addEventListener('focusin', () => header.classList.remove('is-away'));
})();
