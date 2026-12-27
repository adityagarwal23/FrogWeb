(() => {
  const root = document.documentElement;
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behind = $$('.announce, header, main, footer, .float');

  // Welcome screen: closes on Enter, Escape, or by itself after a few seconds
  let open = true;
  behind.forEach(el => el.inert = true);
  $('#enter').focus({ preventScroll: true });
  function enter() {
    if (!open) return;
    open = false;
    $('#welcome').classList.add('gone');
    root.classList.remove('loading');
    root.classList.add('ready');
    behind.forEach(el => el.inert = false);
  }
  $('#enter').onclick = enter;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') enter(); });
  setTimeout(enter, 3800);

  // With no number set, WhatsApp asks the sender to choose a contact.
  $$('[data-wa]').forEach(a => {
    const about = a.dataset.item ? `the wholesale rate for Frog ${a.dataset.item}` : 'rates for Frog products';
    a.href = `https://wa.me/${window.FROG_CONFIG.whatsapp}?text=${encodeURIComponent(`Namaste! I run a shop. Please share ${about}.`)}`;
    a.target = '_blank';
    a.rel = 'noopener';
  });

  // Product filter
  $$('[data-filter]').forEach(btn => btn.onclick = () => {
    $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b === btn));
    $$('.arches li').forEach(li => {
      li.hidden = btn.dataset.filter !== 'all' && li.dataset.type !== btn.dataset.filter;
      li.classList.add('in');
    });
  });

  // Pack row arrows
  $$('[data-slide]').forEach(btn => btn.onclick = () => {
    const row = $('#cats');
    row.scrollBy({ left: btn.dataset.slide * row.clientWidth * .6, behavior: calm ? 'auto' : 'smooth' });
  });

  $('#marquee').innerHTML += $('#marquee').innerHTML; // seamless loop

  // Floating packs lean toward the pointer
  if (!calm && matchMedia('(pointer: fine)').matches) {
    $('.hero').addEventListener('pointermove', e => {
      $('#floaters').style.setProperty('--x', e.clientX / innerWidth - .5);
      $('#floaters').style.setProperty('--y', e.clientY / innerHeight - .5);
    });
  }

  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));

  // Hide the floating button while the contact section has its own
  new IntersectionObserver(([en]) => $('.float').classList.toggle('away', en.isIntersecting)).observe($('#contact'));
})();
