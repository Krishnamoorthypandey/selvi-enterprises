(() => {
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const WA = '917892035017';

  /* ---------- Curtain: preloader + page transitions ---------- */
  const curtain = $('.curtain');
  let busy = false;

  function resetCurtain() {
    curtain.classList.add('no-anim');
    curtain.classList.remove('is-in', 'is-out', 'is-loading');
    void curtain.offsetHeight; // reflow so the reset is instant
    curtain.classList.remove('no-anim');
  }
  async function cover() {
    resetCurtain();
    curtain.classList.add('is-in');
    await wait(900);
  }
  async function uncover() {
    curtain.classList.add('is-out');
    await wait(950);
    resetCurtain();
  }

  async function intro() {
    await wait(1100); // let the loading line finish
    curtain.classList.add('is-out');
    await wait(250);
    root.classList.add('ready');
    await wait(800);
    resetCurtain();
  }
  if (document.readyState === 'complete') intro();
  else window.addEventListener('load', intro, { once: true });
  // safety net: never leave the curtain up
  setTimeout(() => { if (!root.classList.contains('ready')) { root.classList.add('ready'); resetCurtain(); } }, 4500);

  function headerOffset() {
    return ($('.site-header')?.offsetHeight || 0) + 4;
  }
  function jumpTo(hash) {
    const target = hash === '#home' ? document.body : $(hash);
    if (!target) return;
    const top = hash === '#home' ? 0 : target.getBoundingClientRect().top + window.scrollY - headerOffset() + 1;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, top);
    root.style.scrollBehavior = prev;
  }

  async function transitionTo(hash) {
    if (busy) return;
    busy = true;
    closeMenu();
    if (reduce) { jumpTo(hash); busy = false; return; }
    await cover();
    jumpTo(hash);
    history.replaceState(null, '', hash);
    await wait(120);
    await uncover();
    busy = false;
  }

  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const hash = a.getAttribute('href');
      if (hash.length < 2 || !$(hash)) return;
      e.preventDefault();
      // short hops (back-to-top, scroll cue) glide; nav links get the curtain
      if (a.classList.contains('to-top') || a.classList.contains('scroll-cue')) {
        closeMenu();
        window.scrollTo({ top: hash === '#home' ? 0 : $(hash).getBoundingClientRect().top + window.scrollY - headerOffset() + 1, behavior: 'smooth' });
        return;
      }
      transitionTo(hash);
    });
  });

  /* ---------- Mobile menu ---------- */
  const burger = $('.burger');
  function closeMenu() {
    body.classList.remove('menu-open');
    burger?.setAttribute('aria-expanded', 'false');
  }
  burger?.addEventListener('click', () => {
    const open = body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  /* ---------- Header state, progress bar, back-to-top ---------- */
  const header = $('.site-header');
  const bar = $('.progress i');
  const toTop = $('.to-top');
  let ticking = false;
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    header.classList.toggle('scrolled', y > 20);
    toTop.classList.toggle('show', y > window.innerHeight * 0.8);
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    ticking = false;
  }
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();

  /* ---------- Active nav link ---------- */
  const links = $$('.nav-link');
  const sections = links.map(l => $(l.getAttribute('href'))).filter(Boolean);
  const navObs = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => navObs.observe(s));

  /* ---------- Reveal on scroll (with stagger) ---------- */
  $$('[data-stagger]').forEach(group => {
    $$(':scope > [data-reveal]', group).forEach((el, i) => el.style.setProperty('--d', `${Math.min(i * 0.07, 0.6)}s`));
  });
  // clipped elements have no visible area yet, so we watch their parent instead
  const watchers = new Map();
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      revealObs.unobserve(en.target);
      (watchers.get(en.target) || []).forEach(el => {
        el.classList.add('in');
        // clear the stagger delay afterwards so hover effects feel instant
        setTimeout(() => el.style.setProperty('--d', '0s'), 1400);
      });
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach(el => {
    const clipped = el.dataset.reveal === 'clip' || el.parentElement.closest('[data-reveal="clip"]');
    const target = clipped ? (el.closest('[data-reveal="clip"]') || el).parentElement : el;
    if (!watchers.has(target)) { watchers.set(target, []); revealObs.observe(target); }
    watchers.get(target).push(el);
  });

  /* ---------- Counters ---------- */
  const countObs = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      countObs.unobserve(el);
      const end = +el.dataset.count;
      if (reduce) { el.textContent = end; return; }
      const start = performance.now() + 900;
      const dur = 1400;
      const step = now => {
        const t = Math.min(Math.max((now - start) / dur, 0), 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  });
  $$('[data-count]').forEach(el => countObs.observe(el));

  /* ---------- Brand marquee: duplicate for a seamless loop ---------- */
  $$('.marquee-track').forEach(track => {
    $$(':scope > *', track).forEach(n => {
      const c = n.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      track.appendChild(c);
    });
  });

  /* ---------- Product modal ---------- */
  const modal = $('.modal');
  const mImg = $('.modal-img img', modal);
  const mTitle = $('#m-title', modal);
  const mDesc = $('.m-desc', modal);
  const mWa = $('.m-wa', modal);
  let lastFocus = null;

  function openModal(card) {
    lastFocus = card;
    const title = $('.p-title', card).textContent.trim();
    mImg.src = $('.p-img img', card).src;
    mImg.alt = title;
    mTitle.textContent = title;
    mDesc.textContent = $('.p-full', card).textContent.trim();
    mWa.href = `https://wa.me/${WA}?text=${encodeURIComponent(`Hello Selvi Enterprises, I would like a quote for ${title}.`)}`;
    modal.hidden = false;
    body.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('open')));
    $('.modal-close', modal).focus();
  }
  async function closeModal() {
    if (modal.hidden) return;
    modal.classList.remove('open');
    await wait(450);
    modal.hidden = true;
    body.style.overflow = '';
    lastFocus?.focus({ preventScroll: true });
  }
  $$('.product').forEach(card => card.addEventListener('click', () => openModal(card)));
  $$('[data-close]', modal).forEach(el => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeMenu(); }
  });

  /* ---------- Enquiry form -> WhatsApp ---------- */
  const form = $('.enquiry');
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const name = (d.get('name') || '').toString().trim();
    const nameField = form.elements.name;
    if (!name) { nameField.classList.add('invalid'); nameField.focus(); return; }
    nameField.classList.remove('invalid');
    const lines = [
      'Hello Selvi Enterprises,',
      `Name: ${name}`,
      d.get('company') ? `Company: ${d.get('company')}` : '',
      d.get('phone') ? `Phone: ${d.get('phone')}` : '',
      `Requirement: ${d.get('product')}`,
      d.get('message') ? `Message: ${d.get('message')}` : ''
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(lines)}`, '_blank', 'noopener');
  });

  /* ---------- Subtle parallax on the hero mosaic ---------- */
  const mosaic = $('.mosaic');
  if (mosaic && !reduce && window.matchMedia('(pointer: fine)').matches) {
    const hero = $('.hero');
    hero.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      mosaic.style.transform = `perspective(1200px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
    });
    hero.addEventListener('mouseleave', () => { mosaic.style.transform = ''; });
    mosaic.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)';
  }

  const yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();
})();
