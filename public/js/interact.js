/* Things to play with: the SMAAKER sketch, the reminder queue, the project
   filter, glass highlights and the copy button. Works without the other scripts. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (tag, className, text) => {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const pop = (el, from = 'translateY(14px) scale(.96)') => {
    if (!calm) el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
  };

  /* A segmented switch: one pressed button, with a pill that slides under it */
  function segmented(root, onPick) {
    const buttons = $$('button', root), pill = make('i', 'seg-pill');
    root.prepend(pill);
    const place = () => {
      const on = buttons.find(b => b.getAttribute('aria-pressed') === 'true');
      pill.style.width = on.offsetWidth + 'px';
      pill.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    const pick = b => {
      buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      place();
      onPick(b.dataset.value);
    };
    buttons.forEach(b => b.addEventListener('click', () => pick(b)));
    new ResizeObserver(place).observe(root);
    return value => pick(buttons.find(b => b.dataset.value === value));
  }

  /* ── SMAAKER sketch: phone → server → portal, and back ─────────── */
  const demo = $('.demo-stage');
  if (demo) {
    const cart = new Map(), log = $('.demo-log'), list = $('.demo-orders'), place = $('.demo-place');
    const status = $('.demo-status'), empty = $('.demo-empty');
    let number = 1041, queue = Promise.resolve();
    const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
    const show = segmented($('.demo-tabs'), v => { demo.dataset.show = v; });
    const narrow = () => matchMedia('(max-width: 1140px)').matches;

    function write(line, kind) {
      const row = make('div', kind, line);
      log.append(row);
      pop(row, 'translateX(-8px)');
      while (log.children.length > 9) log.firstChild.remove();
    }
    function packet(dir) {
      const wire = $(dir === 'out' ? '.wire-a' : '.wire-b');
      if (calm) return;
      const dot = make('i');
      wire.append(dot);
      dot.animate([{ left: '0%' }, { left: '100%' }], { duration: 620, easing: 'ease-in-out' }).onfinish = () => dot.remove();
    }
    function total() {
      let sum = 0, n = 0;
      cart.forEach((q, item) => { sum += q * item.dataset.price; n += q; });
      place.disabled = !n;
      place.textContent = n ? `Place order · $${sum}` : 'Add something first';
      return { sum, n };
    }
    function add(item) {
      cart.set(item, (cart.get(item) || 0) + 1);
      const badge = $('b', item);
      badge.textContent = cart.get(item);
      pop(badge, 'scale(.3)');
      total();
    }
    async function order() {
      const { sum, n } = total();
      if (!n) return;
      const id = ++number;
      const names = [...cart].map(([item, q]) => `${q} × ${item.dataset.name}`).join(', ');
      cart.forEach((_, item) => { $('b', item).textContent = ''; });
      cart.clear();
      total();
      status.textContent = `Order ${id} sent`;
      queue = queue.then(async () => {
        packet('out');
        if (narrow()) { await wait(350); show('server'); }
        await wait(600); write(`POST /orders  #${id}`, 'call');
        await wait(420); write('lambda   createOrder  ok');
        await wait(380); write('dynamodb put order    ok');
        await wait(380); write('square   sync stock   ok');
        await wait(300); packet('in');
        if (narrow()) { await wait(450); show('portal'); }
        await wait(600);
        empty.hidden = true;
        ticket(id, names, sum);
      });
    }
    function ticket(id, names, sum) {
      const li = make('li'), info = make('div'), b = make('button', '', 'Start');
      info.append(make('strong', '', `#${id} · Table 7`), make('span', '', `${names} · $${sum}`));
      b.type = 'button';
      b.setAttribute('aria-label', `Start order ${id}`);
      b.addEventListener('click', () => {
        const ready = li.dataset.state === 'cooking';
        li.dataset.state = ready ? 'ready' : 'cooking';
        b.textContent = ready ? 'Ready' : 'Mark ready';
        b.setAttribute('aria-label', ready ? `Order ${id} is ready` : `Mark order ${id} ready`);
        b.disabled = ready;
        status.textContent = ready ? `Order ${id} is ready!` : `Order ${id} is being prepared`;
        write(`PATCH /orders/${id}  ${ready ? 'ready' : 'cooking'}`, 'call');
        pop(status);
      });
      li.append(info, b);
      list.prepend(li);
      pop(li);
      while (list.children.length > 4) list.lastChild.remove();
    }
    const items = $$('.demo-item');
    items.forEach(item => item.addEventListener('click', () => add(item)));
    place.addEventListener('click', order);
    addEventListener('guide:add', () => { show('phone'); add(items[0]); setTimeout(() => add(items[2]), 500); });
    addEventListener('guide:order', () => { if (!cart.size) add(items[1]); order(); });
    total();
  }

  /* ── Reminder queue: iOS holds a few, SQLite holds the rest ────── */
  const queueBox = $('.queue');
  if (queueBox) {
    const pills = $('.queue-pills'), stored = $('.queue-stored'), note = $('.queue-note');
    let rest = 190, next = 1;
    const refill = n => { for (let i = 0; i < n && rest; i++, rest--) { const p = make('i', '', next++); pills.append(p); pop(p, 'translateY(-18px) scale(.5)'); } stored.textContent = rest; };
    refill(10);
    const fire = () => {
      const first = pills.firstElementChild;
      if (!first) return;
      note.textContent = `Reminder ${first.textContent} sent.`;
      first.remove();
      if (pills.children.length <= 5) { refill(5); note.textContent += ' Five more scheduled from SQLite.'; }
    };
    $('.queue button').addEventListener('click', fire);
    addEventListener('guide:queue', () => { for (let i = 0; i < 6; i++) setTimeout(fire, i * 420); });
  }

  /* ── Project filter ────────────────────────────────────────────── */
  const filter = $('.project-filter');
  if (filter) {
    const cards = $$('.project-card'), said = $('.project-count');
    const uses = (card, stack) => $$('.tag', card).some(t => t.textContent.includes(stack));
    segmented(filter, stack => {
      let n = 0;
      cards.forEach(card => {
        card.hidden = stack !== 'all' && !uses(card, stack);
        if (card.hidden) return;
        if (!calm && card.classList.contains('is-in')) card.animate([{ opacity: 0, transform: 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: n * 50, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        n++;
      });
      said.textContent = stack === 'all' ? `${n} projects` : `${n} with ${stack}`;
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
    said.textContent = `${cards.length} projects`;
  }

  /* ── Glass: a highlight and a slight tilt that follow the pointer ─ */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const glass = '.tile, .skill-card, .project-card, .meta-card, .lead-card, .timeline-content, .contact-item, .contact-form, .step-card, .hero-stats';
    document.addEventListener('pointermove', e => {
      const card = e.target.closest && e.target.closest(glass);
      if (!card) return;
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (calm) return;
      const k = Math.min(1, 320 / r.width) * 7;
      card.style.setProperty('--ry', ((x - .5) * k).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((.5 - y) * k).toFixed(2) + 'deg');
    }, { passive: true });

    // Buttons lean towards the pointer
    if (!calm) $$('.btn-primary, .btn-ghost, .form-submit, .nav-cta, .tour-button').forEach(b => {
      b.classList.add('leans');
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${((e.clientX - r.left - r.width / 2) * .22).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * .3).toFixed(1)}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  /* ── Copy email ────────────────────────────────────────────────── */
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
    catch { b.textContent = 'Press Ctrl+C'; getSelection().selectAllChildren(b.previousElementSibling); }
    setTimeout(() => { b.textContent = 'Copy'; }, 1800);
  }));
})();
