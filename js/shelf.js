// Stock your shelf: the shutter rolls up, one of each product drops in, and each tap adds another to the shelf and to the list to read out on the call
(() => {
  const shop = document.querySelector('.shop'), slip = document.querySelector('.slip');
  const MOST = 999, FACING = 7;   // the shelf shows this many of each, the tag keeps the full count
  const KEY = 'frog-list';        // kept on this device, so the list survives leaving the page to make the call
  const said = slip.querySelector('[role=status]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let list;
  try { list = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!list || typeof list !== 'object') list = {};

  const lines = [...shop.querySelectorAll('.slot')].map(slot => {
    const id = slot.dataset.item, row = slip.querySelector(`[data-item="${id}"]`), input = row.querySelector('input');
    const pile = slot.querySelector('.pile'), tag = slot.querySelector('.tag-n'), pack = slot.querySelector('.ghost');
    const set = (value, first) => {   // first: filling in the page, not the visitor changing it
      const n = Math.min(MOST, Math.max(0, Math.floor(+value) || 0));
      list[id] = n;
      row.hidden = !n;
      input.value = n;
      tag.textContent = n ? `× ${n}` : '';
      slot.classList.toggle('stocked', n > 0);
      const here = [...pile.querySelectorAll(':scope > span:not(.out)')], want = Math.min(n, FACING);
      for (let i = here.length; i < want; i++) {
        const span = document.createElement('span'), img = pack.cloneNode();
        img.className = '';
        img.loading = 'eager';
        span.className = 'drop-in';
        span.style.setProperty('--wait', `${(i - here.length) * 70}ms`);
        span.append(img);
        pile.append(span);
      }
      here.slice(want).forEach(span => { span.className = 'out'; setTimeout(() => span.remove(), 260); });
      if (!first) {
        land();
        shop.classList.remove('hinting');
        slip.classList.toggle('empty', !lines.some(line => list[line.id]));
        said.textContent = n ? `${n} × ${row.dataset.name} on your list` : `${row.dataset.name} taken off your list`;
        try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
      }
    };
    // The first packs count from the start, but stay out of sight until the shutter is up
    const wait = on => [slot, row].forEach(el => el.classList.toggle('waiting', on));
    const land = () => wait(false);
    slot.addEventListener('click', () => set((list[id] || 0) + 1));
    row.querySelector('.more').addEventListener('click', () => set(list[id] + 1));
    row.querySelector('.less').addEventListener('click', () => {
      set(list[id] - 1);
      if (!list[id]) slot.focus({ preventScroll: true });   // its row has gone, so the keyboard goes back to the shelf
    });
    input.addEventListener('focus', () => input.select());
    input.addEventListener('change', () => set(input.value));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
    return { id, set, wait, land };
  });
  // Their own list if they have one, otherwise one of each
  const fresh = !lines.some(line => list[line.id] >= 1);
  lines.forEach(line => { line.set(fresh ? 1 : list[line.id], true); line.wait(list[line.id] > 0); });
  slip.classList.remove('empty');
  slip.querySelector('.clear').addEventListener('click', () => {
    lines.forEach(line => { if (list[line.id]) line.set(0); });
    said.textContent = 'Your list is empty';
    shop.querySelector('.slot').focus({ preventScroll: true });
  });

  let touched = false;
  shop.closest('.shops').addEventListener('click', e => { if (e.target.closest('button')) touched = true; }, true);
  new IntersectionObserver(([en], me) => {
    if (!en.isIntersecting) return;
    me.disconnect();
    shop.classList.add('open');
    const up = calm ? 0 : 1600, gap = calm ? 0 : 340, some = lines.filter(line => list[line.id]);
    some.forEach((line, i) => setTimeout(line.land, up + i * gap));
    setTimeout(() => { if (!touched) shop.classList.add('hinting'); }, up + some.length * gap + (calm ? 0 : 600));
  }, { threshold: .5 }).observe(shop);
})();
