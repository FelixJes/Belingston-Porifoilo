/* Fixed background scene: a glowing </> mark above a dotted terrain.
   motion.js drives it by tweening the values on `scene.state`. */
(function () {
  const canvas = document.getElementById('scene');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const state = {
    power: 0,   // 0 = flat white mark, 1 = fully lit
    intro: 0,   // 0 = small and centred (loader), 1 = hero position
    hero: 0,    // scroll progress through the hero
    page: 0,    // scroll progress through the whole page
    r: 124, g: 111, b: 255   // colour of the light, set by each section
  };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const COLS = 72, ROWS = 26;
  let w = 0, h = 0, raf = 0, still = false;

  /* The mark and its halo are blurred once into sprites, then only scaled. */
  const SPRITE = 900;
  function sprite(draw) {
    const c = document.createElement('canvas');
    c.width = c.height = SPRITE;
    const g = c.getContext('2d');
    g.translate(SPRITE / 2, SPRITE / 2);
    g.lineCap = g.lineJoin = 'round';
    draw(g);
    return c;
  }
  function strokeMark(g, width) {
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(-88, -62); g.lineTo(-160, 0); g.lineTo(-88, 62);
    g.moveTo(30, -88); g.lineTo(-30, 88);
    g.moveTo(88, -62); g.lineTo(160, 0); g.lineTo(88, 62);
    g.stroke();
  }
  const flat = sprite(g => { g.strokeStyle = '#fff'; strokeMark(g, 34); });
  const lit = sprite(g => {
    [[150, 'rgba(124,111,255,.9)'], [80, 'rgba(150,135,255,.9)'], [30, 'rgba(222,216,255,1)']].forEach(([blur, color]) => {
      g.shadowBlur = blur; g.shadowColor = color; g.strokeStyle = color;
      strokeMark(g, 36);
    });
    g.shadowBlur = 10; g.shadowColor = '#fff'; g.strokeStyle = '#fff';
    strokeMark(g, 34);
  });

  const dust = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random(), z: .25 + Math.random() * .75, s: Math.random() * 6.28
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (still) draw(0);
  }

  const mix = (a, b, t) => a + (b - a) * t;

  function draw(ms) {
    const t = ms / 1000;
    pointer.x += (pointer.tx - pointer.x) * .05;
    pointer.y += (pointer.ty - pointer.y) * .05;

    const { power, intro, hero, page } = state;
    const tint = `${state.r | 0},${state.g | 0},${state.b | 0}`;
    const unit = Math.min(w, h * 1.1);
    const size = unit * mix(.3, 1.15, intro) * (1 + hero * .9);
    const lx = w / 2 + pointer.x * 26 * intro + Math.sin(page * 15) * w * .3 * hero;
    const ly = h * mix(.5, .38, intro) - hero * h * .1 + (pointer.y * 16 + Math.sin(t * .7) * 7) * intro;
    const light = power * mix(1, .62, hero);

    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    // Ambient light
    const radius = Math.max(w, h) * .75;
    const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, radius);
    halo.addColorStop(0, `rgba(${tint},${.34 * light})`);
    halo.addColorStop(.35, `rgba(${tint},${.11 * light})`);
    halo.addColorStop(1, `rgba(${tint},0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    // A second, cooler light low on the far side gives the glass an edge to catch
    if (hero > 0) {
      const bx = w - lx, by = h * (.86 + Math.sin(page * 11) * .1);
      const cool = ctx.createRadialGradient(bx, by, 0, bx, by, radius * .7);
      cool.addColorStop(0, `rgba(61,190,214,${.15 * hero * power})`);
      cool.addColorStop(1, 'rgba(61,190,214,0)');
      ctx.fillStyle = cool;
      ctx.fillRect(0, 0, w, h);
    }

    // Terrain: brighter the closer a dot is to the light
    const horizon = h * mix(.66, .5, hero);
    const drift = t * .25 + page * 14;
    for (let r = 0; r < ROWS; r++) {
      const d = r / (ROWS - 1);
      const near = d * d;
      const spread = mix(w * 1.1, w * 2.6, near);
      const y0 = horizon + near * (h - horizon) * 1.25;
      const px = mix(1, 2.6, near);
      for (let c = 0; c < COLS; c++) {
        const u = c / (COLS - 1) - .5;
        const wave = Math.sin(c * .33 + drift) * Math.cos(r * .45 - drift * .7);
        const x = w / 2 + u * spread - pointer.x * 30 * near;
        const y = y0 - wave * mix(5, 36, near);
        if (x < 0 || x > w || y > h) continue;
        const fall = Math.max(0, 1 - Math.hypot(x - lx, (y - ly) * .8) / (radius * .95));
        const a = fall * fall * (.55 + wave * .45) * mix(.95, .5, hero) * power;
        if (a < .02) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = '#b9b0ff';
        ctx.fillRect(x, y, px, px);
      }
    }

    // Dust
    ctx.fillStyle = '#e4e0ff';
    for (const p of dust) {
      const y = (((p.y - t * .008 * p.z - page * p.z * 1.6) % 1) + 1) % 1 * h;
      const x = p.x * w + Math.sin(t * .3 + p.s) * 14 - pointer.x * 40 * p.z;
      ctx.globalAlpha = power * p.z * (.28 + .22 * Math.sin(t + p.s)) * mix(1, .7, hero);
      ctx.fillRect(x, y, p.z * 2, p.z * 2);
    }

    // The mark
    const fade = Math.max(0, 1 - hero * 1.15);
    if (fade > 0) {
      const tilt = (pointer.x * .12 + Math.sin(t * .5) * .04) * intro;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.transform(1 - Math.abs(tilt) * .4, tilt * .5, pointer.y * .06 * intro, 1, 0, 0);
      ctx.globalAlpha = fade * (1 - power);
      ctx.drawImage(flat, -size / 2, -size / 2, size, size);
      ctx.globalAlpha = fade * power;
      ctx.drawImage(lit, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function loop(ms) { draw(ms); raf = requestAnimationFrame(loop); }
  function play() { if (!raf && !still) raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = e.clientX / w * 2 - 1;
    pointer.ty = e.clientY / h * 2 - 1;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : play());

  window.scene = {
    state,
    start() { resize(); play(); },
    /* One static, lit frame: reduced motion, or animation libraries missing. */
    freeze() {
      still = true; stop();
      Object.assign(state, { power: 1, intro: 1, hero: 0, page: 0 });
      resize();
    }
  };
})();
