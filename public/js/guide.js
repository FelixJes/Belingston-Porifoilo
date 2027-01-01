/* Iniyal, the guide: an orb that explains each section once and answers
   questions when tapped. Her words are in guide-lines.js. */
(function () {
  const script = window.GUIDE_LINES;
  if (!script) return;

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
  const text = $('.guide-text'), actions = $('.guide-actions'), orb = $('.guide-orb');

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
  let timers = [], frame = 0, now = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function hush() {
    turn++;
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(frame);
    audio.pause();
    el.classList.remove('is-talking');
    el.style.setProperty('--mouth', 0);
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
    if (calm) words.forEach(w => w.classList.add('on'));

    const finish = () => {
      if (mine !== turn) return;
      words.forEach(w => w.classList.add('on'));
      hush();
      if (then) then();
    };

    // Silent version, also used to finish a line whose sound got stuck
    const read = from => {
      if (calm) return finish();
      el.classList.add('is-talking');
      let at = from ? 0 : 260;
      words.slice(from).forEach((w, i) => {
        later(() => { w.classList.add('on'); el.style.setProperty('--mouth', i % 2 ? .25 : .7); }, at);
        at += 105 + (/[.!?:,]$/.test(w.textContent) ? 210 : 0);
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
            words.forEach((w, i) => { if (t >= clip.words[i] - .04) w.classList.add('on'); });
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
    orb.setAttribute('aria-expanded', 'true');
    // Only announce what the visitor asked for, and not over the recording
    text.setAttribute('aria-live', asked && !voiceOn ? 'polite' : 'off');
  }
  function close() {
    hush();
    now = null;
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
    actions.replaceChildren(...script.questions.map(item => button(item.q, () => answer(item))));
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

  function showState() {
    const v = $('[data-do="voice"]'), q = $('[data-do="quiet"]');
    v.lastElementChild.textContent = voiceOn ? 'Mute' : 'Hear me';
    v.classList.toggle('is-on', voiceOn);
    q.textContent = quiet ? 'Explain sections: off' : 'Explain sections: on';
    q.setAttribute('aria-pressed', String(!quiet));
  }
  showState();

  orb.addEventListener('click', () => el.classList.contains('is-asked') ? close() : menu(script.hello));
  el.addEventListener('click', e => {
    const control = e.target.closest('[data-do]');
    if (!control) return;
    if (control.dataset.do === 'close') { close(); orb.focus(); }
    if (control.dataset.do === 'quiet') { quiet = !quiet; store.set('guide-quiet', quiet ? '1' : '0'); showState(); }
    if (control.dataset.do === 'voice') {
      voiceOn = !voiceOn;
      store.set('guide-voice', voiceOn ? '1' : '0');
      showState();
      // Start the current line again, aloud or in silence
      if (now) say(now.line, now.then);
    }
  });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); orb.focus(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && el.classList.contains('is-open')) close(); });

  /* ── Explain each section once, when the visitor settles on it ─── */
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
      say(line, () => later(close, 3800));
    }, 500);
  }), { rootMargin: '-45% 0px -45% 0px' });
  Object.entries(script.sections).forEach(([selector, line]) => {
    const target = document.querySelector(selector);
    if (target) { target.guideLine = line; io.observe(target); }
  });

  /* ── She wakes once the hero mark starts to fade, and sleeps at the top */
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
    el.style.setProperty('--look-x', (dx / d * 7 * k).toFixed(1) + 'px');
    el.style.setProperty('--look-y', (dy / d * 6 * k).toFixed(1) + 'px');
  }, { passive: true });
})();
