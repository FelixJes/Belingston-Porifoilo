/* How Iniyal moves: she perches on things, leaps between them, and can be
   dragged and thrown. guide.js decides what she says and where she goes. */
window.GuideBody = function (orb, bubble, calm) {
  const pos = { x: innerWidth / 2, y: innerHeight * .4 };
  const box = { x: 0, y: 0, set: false };
  let mode = 'asleep';        // asleep, rest, jump, drag, thrown
  let perch = null;           // element she sits on, or null for her corner
  let jump = null, speed = { x: 0, y: 0 }, thrownAt = 0, last = 0, raf = 0;
  const small = () => innerWidth <= 600;
  const half = () => orb.offsetWidth / 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const api = { onThrown: null, onPoke: null };

  function visible(el) {
    const r = el.getBoundingClientRect();
    // Clear of the header, and on phones of the bubble along the bottom
    const floor = small() && bubble.classList.contains('is-shown') ? bubble.offsetHeight + 60 : 90;
    return r.width > 0 && r.top > 40 && r.bottom > 200 && r.top < innerHeight - floor && r.right > 60 && r.left < innerWidth - 60;
  }
  function home() {
    const lift = small() && bubble.classList.contains('is-shown') ? bubble.offsetHeight + 14 : 0;
    return { x: innerWidth - half() - (small() ? 22 : 30), y: innerHeight - half() - (small() ? 18 : 28) - lift };
  }
  function goal() {
    if (!perch || !perch.isConnected || !visible(perch)) return home();
    const r = perch.getBoundingClientRect(), h = half();
    // Sitting on the top edge, towards the right corner, and below the header
    return { x: clamp(r.right - h - 18, h + 8, innerWidth - h - 8), y: Math.max(r.top - h * .45, 104) };
  }

  function paint(sx = 1, sy = 1, turn = 0) {
    orb.style.transform = `translate(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  }

  /* The bubble floats beside her, on whichever side has room */
  function placeBubble(ease) {
    const w = bubble.offsetWidth, h = bubble.offsetHeight, r = half();
    let x, y, side;
    if (small()) { x = (innerWidth - w) / 2; y = innerHeight - h - 14; side = 'none'; }
    else {
      side = pos.x - r - w - 40 > 12 ? 'left' : 'right';
      x = side === 'left' ? pos.x - r - w - 30 : pos.x + r + 30;
      x = clamp(x, 12, innerWidth - w - 12);
      y = clamp(pos.y - h + 20, 84, innerHeight - h - 16);
    }
    bubble.dataset.side = side;
    if (!box.set || calm) { box.x = x; box.y = y; box.set = true; }
    box.x += (x - box.x) * ease; box.y += (y - box.y) * ease;
    bubble.style.translate = `${box.x.toFixed(1)}px ${box.y.toFixed(1)}px`;
  }

  function petals(n) {
    if (calm) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'guide-loose';
      document.body.appendChild(p);
      const a = Math.random() * 6.28, d = 40 + Math.random() * 60;
      p.animate([
        { transform: `translate(${pos.x}px, ${pos.y + half() * .6}px) rotate(0) scale(.5)`, opacity: 1 },
        { transform: `translate(${pos.x + Math.cos(a) * d}px, ${pos.y + Math.sin(a) * d * .6 + 50}px) rotate(${Math.random() * 360}deg) scale(1)`, opacity: 0 }
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => p.remove();
    }
  }

  function leap() {
    const to = goal(), dist = Math.hypot(to.x - pos.x, to.y - pos.y);
    if (calm) { mode = 'rest'; Object.assign(pos, to); paint(); placeBubble(1); return; }
    if (dist < 24) { mode = 'rest'; return; }
    jump = { from: { ...pos }, t: -.16, time: clamp(.42 + dist / 2400, .45, .95), high: 60 + dist * .22, spin: to.x > pos.x ? 1 : -1, far: dist > 380 };
    mode = 'jump';
  }

  function frame(ms) {
    const dt = Math.min(.04, (ms - last) / 1000 || .016);
    last = ms;
    if (mode === 'jump') {
      jump.t += dt;
      if (jump.t < 0) {                       // crouch before the leap
        const k = 1 + jump.t / .16;
        paint(1 + .16 * k, 1 - .2 * k);
      } else {
        const k = Math.min(1, jump.t / jump.time), to = goal();
        const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const top = Math.min(jump.high, Math.max(0, Math.min(jump.from.y, to.y) - 50));
        pos.x = jump.from.x + (to.x - jump.from.x) * e;
        pos.y = jump.from.y + (to.y - jump.from.y) * e - 4 * top * k * (1 - k);
        const stretch = Math.sin(k * Math.PI) * .14;
        paint(1 - stretch * .6, 1 + stretch, jump.far ? jump.spin * 360 * e : 0);
        if (k === 1) {
          mode = 'rest';
          petals(5);
          orb.querySelector('.guide-body').animate([{ scale: '1.22 .74' }, { scale: '.92 1.1' }, { scale: '1.04 .97' }, { scale: '1 1' }], { duration: 520, easing: 'ease-out' });
        }
      }
    } else if (mode === 'rest') {
      const to = goal();
      // A perch that scrolled away sends her home with a leap, not a slide
      if (Math.hypot(to.x - pos.x, to.y - pos.y) > 260) leap();
      else { pos.x += (to.x - pos.x) * .4; pos.y += (to.y - pos.y) * .4; paint(); }
    } else if (mode === 'thrown') {
      const r = half();
      speed.y += 2600 * dt;
      pos.x += speed.x * dt; pos.y += speed.y * dt;
      if (pos.x < r || pos.x > innerWidth - r) { pos.x = clamp(pos.x, r, innerWidth - r); speed.x *= -.7; }
      if (pos.y < r || pos.y > innerHeight - r) { pos.y = clamp(pos.y, r, innerHeight - r); speed.y *= -.68; speed.x *= .9; if (Math.abs(speed.y) > 260) petals(2); }
      paint(1, 1, pos.x * 1.1);
      if (ms - thrownAt > 1900) leap();
    } else if (mode === 'drag') paint(1.06, 1.06, clamp(speed.x / 60, -18, 18));
    placeBubble(mode === 'jump' ? .12 : .2);
    raf = requestAnimationFrame(frame);
  }

  /* ── Drag, throw, poke ─────────────────────────────────────────── */
  let held = null, moved = false;
  orb.addEventListener('pointerdown', e => {
    if (e.button || mode === 'asleep') return;
    held = { x: e.clientX - pos.x, y: e.clientY - pos.y, sx: e.clientX, sy: e.clientY, at: performance.now() };
    moved = false;
    orb.setPointerCapture(e.pointerId);
  });
  orb.addEventListener('pointermove', e => {
    if (!held || calm) return;
    if (!moved && Math.hypot(e.clientX - held.sx, e.clientY - held.sy) < 8) return;
    moved = true;
    mode = 'drag';
    const now = performance.now(), dt = Math.max(8, now - held.at) / 1000;
    const x = e.clientX - held.x, y = e.clientY - held.y;
    speed.x = speed.x * .6 + (x - pos.x) / dt * .4;
    speed.y = speed.y * .6 + (y - pos.y) / dt * .4;
    pos.x = x; pos.y = y; held.at = now;
  });
  const release = () => {
    if (!held) return;
    const idle = performance.now() - held.at > 90;
    held = null;
    if (!moved) return;
    if (idle) speed.x = speed.y = 0;
    speed.x = clamp(speed.x, -2600, 2600); speed.y = clamp(speed.y, -2600, 2600);
    thrownAt = performance.now();
    const fast = Math.hypot(speed.x, speed.y) > 700;
    if (fast) { mode = 'thrown'; if (api.onThrown) api.onThrown(); } else leap();
  };
  orb.addEventListener('pointerup', release);
  orb.addEventListener('pointercancel', release);
  // A drag must not also count as a tap
  orb.addEventListener('click', e => { if (moved) { moved = false; e.stopImmediatePropagation(); } });

  return Object.assign(api, {
    wake() {
      if (mode !== 'asleep') return;
      Object.assign(pos, { x: innerWidth / 2, y: innerHeight * .4 });
      box.set = false;
      perch = null;
      last = performance.now();
      leap();
      if (calm) { mode = 'rest'; addEventListener('resize', leap); return; }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    sleep() { mode = 'asleep'; perch = null; cancelAnimationFrame(raf); },
    /* Jump onto an element. Returns false if it is not on screen. */
    sitOn(el) {
      if (calm || !el || !visible(el)) return false;
      if (perch === el) return true;
      perch = el;
      if (mode === 'rest' || mode === 'jump') leap();
      return true;
    },
    goHome() { if (perch) { perch = null; if (mode === 'rest') leap(); } },
    hop() { if (mode === 'rest' && !calm) { orb.animate([{ translate: '0 0' }, { translate: '0 -26px' }, { translate: '0 0' }, { translate: '0 -8px' }, { translate: '0 0' }], { duration: 760, easing: 'ease-in-out' }); } },
    petals,
    refresh() { if (calm) { Object.assign(pos, goal()); paint(); } placeBubble(calm ? 1 : .2); },
    visible
  });
};
