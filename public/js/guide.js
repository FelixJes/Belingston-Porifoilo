/* The guide: an orb that explains each section once, and answers questions
   when tapped. Everything it says lives in LINES and QUESTIONS below. */
(function () {
  const LINES = {
    '#intro': "Hi, I'm the guide! Keep scrolling and I'll explain everything. Short version: Belingiston builds apps end to end, from the Flutter screens to the servers behind them.",
    '#about': '6+ years of development, 4+ of them in Flutter. Now leading Flutter development at Sumanas Technology.',
    '#skills': 'Twelve cards, one theme: Flutter up front, Node.js and PHP behind it, and real-time everything in between.',
    '#projects': 'In a hurry? Start with these two. Stutzee was moved from GetX to BLoC, and Medizura runs video consultations over WebRTC.',
    '.achievement-card': 'My favourite. iOS allows only 64 pending notifications per app, so this system schedules a few at a time and refills itself.',
    '#experience': 'Web developer in 2020, team lead by 2024, senior Flutter developer today.',
    '#leadership': 'Code is half the job. The other half is here: reviews, standards and mentoring.',
    '#education': 'First a diploma in mechanical engineering, then a B.E. And then software won.',
    '#contact': "That's everything! Your turn: write a message, and Belingiston will take it from here."
  };
  const QUESTIONS = [
    { q: 'Who is Belingiston?', a: 'A Senior Full Stack Developer from Thoothukudi, India, with 6+ years of experience and 11+ production apps shipped.', link: ['Read more', '#about'] },
    { q: 'What should I look at first?', a: 'The medication reminder in Medizura. It works around a hard iOS limit of 64 pending notifications, and it is live in production.', link: ['See the projects', '#projects'] },
    { q: "What's the tech stack?", a: 'Flutter and Dart for mobile, React and Next.js for web, Node.js and PHP for the backend, with Firebase, GCP, AWS and Docker underneath.', link: ['See all skills', '#skills'] },
    { q: 'Available for work?', a: 'Yes! Open to full-time roles, contract work and freelance Flutter projects.', link: ['Get in touch', '#contact'] }
  ];

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
  };
  const canSpeak = 'speechSynthesis' in window;
  let voice = false;
  let quiet = store.get('guide-quiet') === '1';
  let timers = [];

  const el = document.createElement('aside');
  el.id = 'guide';
  el.setAttribute('aria-label', 'Portfolio guide');
  el.innerHTML = `
    <div class="guide-bubble" id="guideBubble">
      <p class="guide-text"></p>
      <div class="guide-actions"></div>
      <div class="guide-tools">
        ${canSpeak ? '<button type="button" data-do="voice" aria-pressed="false">Voice off</button>' : ''}
        <button type="button" data-do="quiet" aria-pressed="false"></button>
        <button type="button" data-do="close">Close</button>
      </div>
    </div>
    <button type="button" class="guide-orb" aria-expanded="false" aria-controls="guideBubble" aria-label="Ask the guide">
      <span class="guide-body"><span class="guide-eyes"><i></i><i></i></span></span>
    </button>`;
  document.body.appendChild(el);

  const $ = s => el.querySelector(s);
  const text = $('.guide-text'), actions = $('.guide-actions'), orb = $('.guide-orb');

  function hush() {
    timers.forEach(clearTimeout);
    timers = [];
    if (canSpeak) speechSynthesis.cancel();
    el.classList.remove('is-talking');
  }

  function say(line, then) {
    hush();
    const words = line.split(' ').map(w => {
      const s = document.createElement('span');
      s.textContent = w;
      return s;
    });
    text.replaceChildren(...words.flatMap(w => [w, ' ']));
    if (voice) speechSynthesis.speak(new SpeechSynthesisUtterance(line));
    if (calm) { words.forEach(w => w.classList.add('on')); if (then) then(); return; }

    el.classList.add('is-talking');
    let at = 260;
    words.forEach(w => {
      timers.push(setTimeout(() => w.classList.add('on'), at));
      at += (voice ? 250 : 95) + (/[.!?:,]$/.test(w.textContent) ? 200 : 0);
    });
    timers.push(setTimeout(() => { el.classList.remove('is-talking'); if (then) then(); }, at));
  }

  function open(asked) {
    el.classList.add('is-open');
    el.classList.toggle('is-asked', asked);
    orb.setAttribute('aria-expanded', 'true');
    // Only announce what the visitor asked for, not the scroll commentary
    text.setAttribute('aria-live', asked ? 'polite' : 'off');
  }
  function close() {
    hush();
    el.classList.remove('is-open', 'is-asked');
    orb.setAttribute('aria-expanded', 'false');
  }

  function button(label, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }
  function menu(line) {
    open(true);
    actions.replaceChildren(...QUESTIONS.map(item => button(item.q, () => answer(item))));
    say(line);
  }
  function answer(item) {
    const link = document.createElement('a');
    link.href = item.link[1];
    link.textContent = item.link[0];
    link.addEventListener('click', close);
    const back = button('Ask something else', () => { menu('What else would you like to know?'); actions.firstChild.focus(); });
    actions.replaceChildren(link, back);
    link.focus({ preventScroll: true });
    say(item.a);
  }

  function showQuiet() {
    const b = $('[data-do="quiet"]');
    b.textContent = quiet ? 'Tips off' : 'Tips on';
    b.setAttribute('aria-pressed', String(!quiet));
  }
  showQuiet();

  orb.addEventListener('click', () => el.classList.contains('is-asked') ? close() : menu('Ask me anything about Belingiston.'));
  $('.guide-tools').addEventListener('click', e => {
    const what = e.target.dataset.do;
    if (what === 'close') { close(); orb.focus(); }
    if (what === 'quiet') { quiet = !quiet; store.set('guide-quiet', quiet ? '1' : '0'); showQuiet(); }
    if (what === 'voice') {
      voice = !voice;
      e.target.textContent = voice ? 'Voice on' : 'Voice off';
      e.target.setAttribute('aria-pressed', String(voice));
      voice ? say(text.textContent.trim()) : speechSynthesis.cancel();
    }
  });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); orb.focus(); } });

  /* Explain each section once, when the visitor settles on it */
  let settle, current;
  const io = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    // Sections that are only scrolled past never get to speak
    if (!isIntersecting) { if (current === target) clearTimeout(settle); return; }
    clearTimeout(settle);
    current = target;
    if (!target.guideLine) return;
    settle = setTimeout(() => {
      if (quiet || calm || el.classList.contains('is-asked')) return;
      const line = target.guideLine;
      target.guideLine = null;
      actions.replaceChildren();
      open(false);
      say(line, () => timers.push(setTimeout(close, 3800)));
    }, 500);
  }), { rootMargin: '-45% 0px -45% 0px' });
  Object.entries(LINES).forEach(([selector, line]) => {
    const target = document.querySelector(selector);
    if (target) { target.guideLine = line; io.observe(target); }
  });

  /* It wakes up once the hero mark starts to fade, and sleeps back at the top */
  let last = scrollY, stretch = 0;
  function onScroll() {
    const awake = scrollY > innerHeight * .45;
    if (!awake && el.classList.contains('is-awake')) { clearTimeout(settle); close(); }
    el.classList.toggle('is-awake', awake);
    if (!calm) {
      stretch = stretch * .8 + Math.max(-60, Math.min(60, scrollY - last)) * .2;
      last = scrollY;
      el.style.setProperty('--pull', (-stretch * .5).toFixed(1) + 'px');
      el.style.setProperty('--tall', (1 + Math.abs(stretch) * .005).toFixed(3));
      clearTimeout(onScroll.rest);
      onScroll.rest = setTimeout(() => { stretch = 0; el.style.setProperty('--pull', '0px'); el.style.setProperty('--tall', 1); }, 90);
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (!calm) addEventListener('pointermove', e => {
    if (!el.classList.contains('is-awake')) return;
    const r = orb.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200);
    el.style.setProperty('--look-x', (dx / d * 8 * k).toFixed(1) + 'px');
    el.style.setProperty('--look-y', (dy / d * 7 * k).toFixed(1) + 'px');
  }, { passive: true });
})();
