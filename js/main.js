(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  // With no number set, WhatsApp asks the sender to choose a contact.
  $$('[data-wa]').forEach(a => {
    // The message arrives half written, so a shopkeeper only fills two blanks
    const text = `Hello! I run a shop. Please share shop rates for Frog ${a.dataset.item || 'products'}.\nShop name: \nTown: `;
    a.href = `https://wa.me/${window.FROG_CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
    a.target = '_blank';
    a.rel = 'noopener';
  });

  $('#marquee').innerHTML += $('#marquee').innerHTML; // seamless loop

  // Products and balls drift with the pointer
  const hero = $('.hero');
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    hero.addEventListener('pointermove', e => {
      if (document.documentElement.classList.contains('paused')) return;
      hero.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3));
      hero.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
    });
  }

  // Visitors can stop the moving strip, rays and floating packs
  const motion = $('.motion');
  motion.addEventListener('click', () => {
    const paused = document.documentElement.classList.toggle('paused');
    motion.setAttribute('aria-pressed', paused);
    motion.firstElementChild.className = paused ? 'ph ph-play' : 'ph ph-pause';
  });

  // Put the current season first and flag it, then the one to order ahead for
  const seasons = [...$$('.season')];
  const month = String(new Date().getMonth() + 1);
  const current = seasons.findIndex(s => s.dataset.months.split(',').includes(month));
  seasons.forEach((s, n) => {
    const card = seasons[(current + n) % seasons.length];
    card.parentNode.append(card);
    if (n < 2) card.insertAdjacentHTML('afterbegin', `<span class="tag">${n ? 'Order ahead' : 'Stock up now'}</span>`);
    if (!n) card.classList.add('now');
  });

  const toggle = $('.toggle'), menu = $('#menu');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    $('main').inert = $('footer').inert = open;
  };
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  matchMedia('(min-width: 801px)').addEventListener('change', () => setMenu(false));

  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));

  // Mark the section being read in the navigation
  const spy = new IntersectionObserver(entries => entries.forEach(en => {
    $$(`.links a[href="#${en.target.id}"]`).forEach(a => en.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('#products, #season, #order, #why').forEach(s => spy.observe(s));

  // Scroll story: each product takes the stage, then all three line up
  const story = $('.story');
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    story.classList.add('live');
    const lines = story.querySelectorAll('h2'), actors = story.querySelectorAll('.actor'), drops = story.querySelectorAll('.drop');
    const cast = story.querySelector('.cast'), end = story.querySelector('.end');
    let shown = -1, now = 0, running = false;
    const mix = (a, b, t) => a + (b - a) * t;
    const goal = () => {
      const r = story.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))) * 3;
    };
    // Where each product stands in each of the four scenes: [x, scale, tilt, lift]
    const poses = () => {
      const W = cast.clientWidth, away = innerWidth, h = actors[0].offsetHeight;
      const [a, b, c] = [...actors].map(el => el.offsetWidth || 1);
      let line;   // the last scene: two shelves on a phone, one row on wider screens
      if (W < 560) {
        const k = Math.min(.6, (W - 16) / a, (W - 24) / (b + c), (cast.clientHeight * .5 - 8) / h), up = h * k / 2 + 6, total = (b + c) * k + 8;
        line = [[0, k, -2, -up], [(b * k - total) / 2, k, 0, up], [(total - c * k) / 2, k, 0, up]];
      } else {
        const sum = a + b + c, k = Math.min(.78, (W - 32) / sum);
        const gap = Math.max(8, Math.min(64, (W - 16 - sum * k) / 2)), half = (sum * k + gap * 2) / 2;
        line = [[a * k / 2 - half, k, -2, 0], [(a + b / 2) * k + gap - half, k, 0, 0], [half - c * k / 2, k, 2, 0]];
      }
      return [
        [[0, 1, -3, 0], [-away, .8, 0, 0], [-away, .8, 0, 0], line[0]],
        [[away, .8, 12, 0], [0, 1, 2, 0], [-away, .8, 0, 0], line[1]],
        [[away, .8, 0, 0], [away, .8, 12, 0], [0, 1, -2, 0], line[2]]
      ];
    };
    const draw = s => {
      const i = Math.min(2, Math.floor(s));
      let t = Math.min(1, Math.max(0, (s - i - .3) / .5));   // hold still while people read
      t = t * t * (3 - 2 * t);
      poses().forEach((p, n) => {
        const [x, k, r, lift] = p[i].map((v, m) => mix(v, p[i + 1][m], t));
        const y = lift - cast.clientHeight * .8 * (1 - k) * .5;   // keep small packs centred
        actors[n].style.transform = `translate(calc(-50% + ${x}px), ${y}px) scale(${k}) rotate(${r}deg)`;
      });
      const burst = Math.max(0, 1 - s / .8), W = cast.clientWidth, H = cast.clientHeight;
      drops.forEach((d, n) => {
        const ang = n / drops.length * Math.PI * 2 + .4, far = .45 + (1 - burst) * .4;
        d.style.transform = `translate(${Math.cos(ang) * W * far}px, ${Math.sin(ang) * H * (far + .08) - H * .4}px) rotate(${s * 200}deg)`;
        d.style.opacity = s < .8 ? Math.min(1, burst * 2) : 0;
      });
      const scene = Math.round(t) + i;
      if (scene !== shown) {
        shown = scene;
        story.dataset.scene = scene;
        lines.forEach((l, n) => l.classList.toggle('on', n === scene));
        end.inert = scene !== 3;
      }
    };
    const loop = () => {
      const g = goal();
      now += (g - now) * .14;
      if (Math.abs(g - now) < .001) now = g;
      draw(now);
      if (now !== g) requestAnimationFrame(loop); else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', () => draw(now));
    actors.forEach(img => img.addEventListener('load', () => draw(now)));
    now = goal();
    draw(now);
  }
})();
