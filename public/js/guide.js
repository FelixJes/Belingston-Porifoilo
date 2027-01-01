/* Iniyal, the guide: explains each section once, answers questions, and leads
   the tour. Her words are in guide-lines.js, her movement in guide-body.js. */
(function () {
  const script = window.GUIDE_LINES;
  if (!script || !window.GuideBody) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
  };
  let voiceOn = store.get('guide-voice') === '1';
  let quiet = store.get('guide-quiet') === '1';

  const el = document.createElement('aside');
  el.id = 'guide';
  el.setAttribute('aria-label', 'Iniyal, the portfolio guide');
  el.innerHTML = `
    <div class="guide-bubble" id="guideBubble">
      <div class="guide-top">
        <span class="guide-name">Iniyal</span>
        <button type="button" data-do="voice">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path class="waves" d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>
          <span></span>
        </button>
      </div>
      <p class="guide-text"></p>
      <div class="guide-actions"></div>
      <div class="guide-tour">
        <span class="guide-count"></span>
        <button type="button" data-do="next">Next</button>
        <button type="button" data-do="stop">Stop tour</button>
      </div>
      <div class="guide-tools">
        <button type="button" data-do="quiet" aria-pressed="false"></button>
        <button type="button" data-do="close">Close</button>
      </div>
    </div>
    <button type="button" class="guide-orb" aria-expanded="false" aria-controls="guideBubble" aria-label="Ask Iniyal">
      <span class="guide-petals" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>
      <span class="guide-body"><span class="guide-face"><i class="eye"></i><i class="eye"></i><i class="mouth"></i></span></span>
    </button>`;
  document.body.appendChild(el);

  const $ = s => el.querySelector(s);
  const text = $('.guide-text'), actions = $('.guide-actions'), count = $('.guide-count');
  const orb = $('.guide-orb'), bubble = $('.guide-bubble');
  const body = window.GuideBody(orb, bubble, calm);

  /* ── Voice: recordings, with the time each word starts ─────────── */
  const audio = new Audio();
  audio.preload = 'auto';
  let recordings;
  function loadRecordings() {
    recordings = recordings || fetch('audio/voice.json').then(r => r.ok ? r.json() : Promise.reject(r.status))
      .catch(() => { recordings = null; return {}; });
    return recordings;
  }
  if (voiceOn) loadRecordings();

  /* ── Speaking ──────────────────────────────────────────────────── */
  let turn = 0;            // raised whenever she starts or stops, so stale work can tell
  let timers = [], frame = 0, now = null, pointed = null, touring = false, stop = -1;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  /* Glow on whatever she is talking about */
  function point(target) {
    if (pointed) pointed.classList.remove('guide-look');
    pointed = target;
    if (pointed) pointed.classList.add('guide-look');
  }

  function hush() {
    turn++;
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(frame);
    audio.pause();
    el.classList.remove('is-talking');
    el.style.setProperty('--mouth', 0);
    point(null);
  }

  async function say(line, then) {
    hush();
    const mine = turn;
    now = { line, then };
    const words = line.text.split(' ').map(w => {
      const s = document.createElement('span');
      s.textContent = w;
      return s;
    });
    text.replaceChildren(...words.flatMap(w => [w, ' ']));
    body.refresh();

    // Jump to the thing she is describing when she reaches its phrase
    const steps = (line.steps || []).map(([phrase, selector, event]) =>
      ({ at: line.text.slice(0, line.text.indexOf(phrase)).split(' ').length - 1, selector, event }));
    const light = i => {
      if (words[i].classList.contains('on')) return;
      words[i].classList.add('on');
      const step = calm ? null : steps.find(s => s.at === i);
      const target = step && document.querySelector(step.selector);
      if (!target) return;
      const away = touring && !body.visible(target);
      if (away) bring(target);
      // A long scroll may still be running, so look again for a moment
      const land = tries => { if (body.sitOn(target)) point(target); else if (tries) later(() => land(tries - 1), 200); };
      if (away) later(() => land(5), 800); else land(0);
      if (step.event && touring) later(() => dispatchEvent(new CustomEvent(step.event)), away ? 1400 : 600);
    };
    if (calm) words.forEach(w => w.classList.add('on'));

    const finish = () => {
      if (mine !== turn) return;
      words.forEach(w => w.classList.add('on'));
      hush();
      if (then) then();
    };

    // Silent version, also used to finish a line whose sound got stuck
    const read = from => {
      if (calm) { later(finish, then && touring ? 900 + words.length * 260 : 0); return; }
      el.classList.add('is-talking');
      let at = from ? 0 : 260;
      words.slice(from).forEach((w, i) => {
        later(() => { light(from + i); el.style.setProperty('--mouth', i % 2 ? .25 : .7); }, at);
        at += 125 + (/[.!?:,]$/.test(w.textContent) ? 260 : 0);
      });
      later(finish, at);
    };

    if (voiceOn) {
      const clip = (await loadRecordings())[line.id];
      if (mine !== turn) return;
      if (clip && clip.text === line.text) {
        try {
          audio.src = `audio/${line.id}.mp3?v=${clip.v}`;
          await audio.play();
          if (mine !== turn) return;
          el.classList.toggle('is-talking', !calm);
          let heard = -1, movedAt = performance.now();
          const follow = () => {
            if (mine !== turn) return;
            const t = audio.currentTime;
            if (t !== heard) { heard = t; movedAt = performance.now(); }
            else if (!audio.ended && performance.now() - movedAt > 1500) {
              audio.pause();
              return read(words.filter(w => w.classList.contains('on')).length);
            }
            words.forEach((w, i) => { if (t >= clip.words[i] - .04) light(i); });
            if (!calm) el.style.setProperty('--mouth', (clip.level[Math.floor(t * 20)] || 0) / 9);
            if (audio.ended) finish(); else frame = requestAnimationFrame(follow);
          };
          follow();
          return;
        } catch {
          // Browsers block sound until the page is clicked; carry on in text
          if (mine !== turn) return;
        }
      }
    }
    read(0);
  }

  /* ── Bubble ────────────────────────────────────────────────────── */
  function open(asked) {
    el.classList.add('is-open');
    el.classList.toggle('is-asked', asked);
    bubble.classList.add('is-shown');
    orb.setAttribute('aria-expanded', 'true');
    // Only announce what the visitor asked for, and not over the recording
    text.setAttribute('aria-live', asked && !voiceOn ? 'polite' : 'off');
  }
  function close() {
    hush();
    now = null;
    endTour();
    el.classList.remove('is-open', 'is-asked');
    bubble.classList.remove('is-shown');
    orb.setAttribute('aria-expanded', 'false');
    body.goHome();
  }

  function button(label, onClick, className = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.className = className;
    b.addEventListener('click', onClick);
    return b;
  }
  function menu(line) {
    endTour();
    body.goHome();
    actions.replaceChildren(
      button('Show me around', startTour, 'is-main'),
      ...script.questions.map(item => button(item.q, () => answer(item))));
    open(true);
    say(line);
  }
  function answer(item) {
    const link = document.createElement('a');
    link.href = item.link[1];
    link.textContent = item.link[0];
    link.addEventListener('click', close);
    const back = button('Ask something else', () => { menu(script.again); actions.firstChild.focus(); });
    actions.replaceChildren(link, back);
    link.focus({ preventScroll: true });
    say(item);
  }
  /* A short reaction that closes itself */
  function react(line) {
    endTour();
    actions.replaceChildren();
    open(false);
    say(line, () => later(close, 1400));
  }

  function showState() {
    const v = $('[data-do="voice"]'), q = $('[data-do="quiet"]');
    v.lastElementChild.textContent = voiceOn ? 'Mute' : 'Hear me';
    v.classList.toggle('is-on', voiceOn);
    q.textContent = quiet ? 'Explain sections: off' : 'Explain sections: on';
    q.setAttribute('aria-pressed', String(!quiet));
  }
  showState();

  /* ── The tour ──────────────────────────────────────────────────── */
  const stops = Object.entries(script.sections).filter(([selector]) => document.querySelector(selector));
  const mark = section => { section.guideLine = null; };

  function bring(target) {
    const offset = -Math.max(140, innerWidth <= 600 ? 0 : (innerHeight - target.offsetHeight) / 2);
    if (window.lenis) window.lenis.scrollTo(target, { duration: 1.1, offset, force: true });
    else target.scrollIntoView({ block: 'center' });
  }
  function startTour() {
    touring = true;
    stop = -1;
    clearTimeout(settle);
    el.classList.add('is-awake', 'is-touring');
    body.wake();
    // Starting the tour is a click, so sound is allowed. An earlier mute stands.
    if (store.get('guide-voice') !== '0') voiceOn = true;
    showState();
    actions.replaceChildren();
    count.textContent = 'Guided tour';
    open(false);
    say(script.tour, nextStop);
  }
  function nextStop() {
    if (!touring) return;
    hush();
    if (++stop >= stops.length) { close(); return; }
    const [selector, line] = stops[stop];
    const section = document.querySelector(selector);
    mark(section);
    const top = section.querySelector('.section-header') || section;
    if (window.lenis) {
      window.lenis.start();
      window.lenis.scrollTo(top, { duration: 1.5, offset: section === top ? -140 : -120, force: true });
    } else top.scrollIntoView();
    later(() => {
      count.textContent = `${stop + 1} of ${stops.length}`;
      say(line, () => later(nextStop, 1100));
    }, calm ? 0 : 1300);
  }
  function endTour() {
    touring = false;
    el.classList.remove('is-touring');
  }
  // Scrolling by hand takes the lead back
  ['wheel', 'touchmove'].forEach(type => addEventListener(type, e => {
    if (touring && !el.contains(e.target)) close();
  }, { passive: true }));
  document.addEventListener('click', e => { if (e.target.closest('[data-tour]')) startTour(); });

  /* ── Controls ──────────────────────────────────────────────────── */
  el.addEventListener('click', e => {
    const control = e.target.closest('[data-do]');
    if (!control) return;
    const what = control.dataset.do;
    if (what === 'close' || what === 'stop') { close(); orb.focus({ preventScroll: true }); }
    if (what === 'next') nextStop();
    if (what === 'quiet') { quiet = !quiet; store.set('guide-quiet', quiet ? '1' : '0'); showState(); }
    if (what === 'voice') {
      voiceOn = !voiceOn;
      store.set('guide-voice', voiceOn ? '1' : '0');
      showState();
      // Start the current line again, aloud or in silence
      if (now) say(now.line, now.then);
    }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && el.classList.contains('is-open')) { close(); orb.focus({ preventScroll: true }); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && el.classList.contains('is-open')) close(); });

  /* ── Playing with her ──────────────────────────────────────────── */
  let pokes = [];
  orb.addEventListener('click', () => {
    const t = performance.now();
    pokes = pokes.filter(p => t - p < 1300).concat(t);
    body.petals(3);
    if (pokes.length >= 3) { pokes = []; body.hop(); react(script.tickle); return; }
    el.classList.contains('is-asked') ? close() : menu(script.hello);
  });
  body.onThrown = () => react(script.toss);

  // Left alone for a while, she hops, then dozes off
  let idle;
  function wait() {
    clearTimeout(idle);
    el.classList.remove('is-sleepy');
    idle = setTimeout(() => {
      if (el.classList.contains('is-open')) return;
      body.hop();
      idle = setTimeout(() => el.classList.add('is-sleepy'), 15000);
    }, 14000);
  }
  ['pointermove', 'scroll', 'keydown', 'pointerdown'].forEach(type => addEventListener(type, wait, { passive: true }));
  wait();

  /* ── Explain each section once, when the visitor settles on it ─── */
  let settle, current;
  const io = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    // Sections that are only scrolled past never get to speak
    if (!isIntersecting) { if (current === target) clearTimeout(settle); return; }
    clearTimeout(settle);
    current = target;
    if (!target.guideLine) return;
    settle = setTimeout(() => {
      if (quiet || calm || touring || !target.guideLine || el.classList.contains('is-asked')) return;
      const line = target.guideLine;
      mark(target);
      actions.replaceChildren();
      open(false);
      say(line, () => later(close, 3200));
    }, 500);
  }), { rootMargin: '-45% 0px -45% 0px' });
  stops.forEach(([selector, line]) => {
    const target = document.querySelector(selector);
    target.guideLine = line;
    io.observe(target);
  });

  /* ── She wakes once the hero mark starts to fade, and sleeps at the top */
  function onScroll() {
    const awake = touring || scrollY > innerHeight * .45;
    if (awake === el.classList.contains('is-awake')) return;
    if (!awake) { clearTimeout(settle); close(); body.sleep(); }
    el.classList.toggle('is-awake', awake);
    if (awake) body.wake();
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (!calm) addEventListener('pointermove', e => {
    if (!el.classList.contains('is-awake')) return;
    const r = orb.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200);
    el.style.setProperty('--look-x', (dx / d * 7 * k).toFixed(1) + 'px');
    el.style.setProperty('--look-y', (dy / d * 6 * k).toFixed(1) + 'px');
  }, { passive: true });
})();
