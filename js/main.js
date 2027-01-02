(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  // The floating button waits until the banner's own button is gone, then steps aside while another button passes under it
  const float = $('.float'), under = new Set();
  let corner, banner = true;
  const show = () => float.classList.toggle('aside', banner || under.size > 0);
  new IntersectionObserver(([en]) => { banner = en.isIntersecting; show(); }, { rootMargin: '-72px 0px 0px' }).observe($('.hero .btn'));
  const guard = () => {
    if (corner) corner.disconnect();
    under.clear();
    const r = 88;   // the button and the gap around it
    corner = new IntersectionObserver(entries => {
      entries.forEach(en => under[en.isIntersecting ? 'add' : 'delete'](en.target));
      show();
    }, { rootMargin: `${r - innerHeight}px 0px 0px ${r - document.documentElement.clientWidth}px` });
    $$('main .btn, main button').forEach(b => corner.observe(b));
  };
  guard();
  addEventListener('resize', guard);

  // Products and balls drift with the pointer
  const hero = $('.hero');
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    hero.addEventListener('pointermove', e => {
      if (document.documentElement.classList.contains('paused')) return;
      hero.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3));
      hero.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
    });
  }

  // The banner curtain sways. The graphics chip bends one still picture, so there is no video to download
  const sway = () => {
    const canvas = $('.sky canvas');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;   // the still picture behind the canvas stays
    const img = new Image();
    img.onload = () => {
      const program = gl.createProgram();
      [[gl.VERTEX_SHADER, `attribute vec2 p; varying vec2 v;
        void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`],
      [gl.FRAGMENT_SHADER, `precision mediump float;
        varying vec2 v; uniform sampler2D img; uniform vec2 crop; uniform float t;
        void main(){
          float hang = .25 + .75 * v.y;   // held at the rail, loosest at the hem
          float a = sin(v.x * 9. + v.y * 3. + t * .9), b = sin(v.x * 17. - v.y * 5. - t * 1.3);
          vec2 uv = (v - .5) * crop + .5;
          uv += vec2(a * .016 + b * .006, sin(v.x * 6. + t * .7) * .008) * hang;
          gl_FragColor = vec4(texture2D(img, uv).rgb * (1. + (a * .028 + b * .012) * hang), 1.);
        }`]].forEach(([type, source]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      });
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const p = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      const time = gl.getUniformLocation(program, 't'), crop = gl.getUniformLocation(program, 'crop');
      let visible = true, last = 0, elapsed = 0;
      const paint = () => { gl.uniform1f(time, elapsed / 1000 % (20 * Math.PI)); gl.drawArrays(gl.TRIANGLES, 0, 3); };   // the clock wraps without a seam
      const size = () => {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
        const r = canvas.width / canvas.height / (img.width / img.height);
        gl.uniform2f(crop, Math.min(1, r) * .94, Math.min(1, 1 / r) * .94);
        paint();
      };
      size();
      addEventListener('resize', size);
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe($('.hero'));
      const frame = ms => {
        requestAnimationFrame(frame);
        if (!visible || document.documentElement.classList.contains('paused') || ms - last < 32) return;
        elapsed += Math.min(ms - last, 64);
        last = ms;
        paint();
      };
      requestAnimationFrame(frame);
      canvas.classList.add('ready');
    };
    img.src = 'assets/scenes/curtain.webp';
  };
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) sway();

  // Visitors can stop the curtain, the floating packs and the slideshow. The button is in both places
  const motions = $$('.motion');
  motions.forEach(motion => motion.addEventListener('click', () => {
    const paused = document.documentElement.classList.toggle('paused');
    motions.forEach(m => { m.setAttribute('aria-pressed', paused); m.firstElementChild.className = paused ? 'ph ph-play' : 'ph ph-pause'; });
  }));

  const toggle = $('.toggle'), menu = $('#menu');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    $('main').inert = float.inert = open;
  };
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false));

  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));
  // The order steps wait until they are properly in view, then load
  new IntersectionObserver(([en], me) => { if (en.isIntersecting) { en.target.classList.add('in'); me.disconnect(); } }, { threshold: .45 }).observe($('.load'));

  // Mark the section being read in the navigation: only the later one where two meet
  const reading = new Set();
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => reading[en.isIntersecting ? 'add' : 'delete'](en.target.id));
    const links = [...$$('.links a')], now = links.filter(a => reading.has(a.hash.slice(1))).pop();
    links.forEach(a => a === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('#products, #wipe, #shops, #about, #order').forEach(s => spy.observe(s));

  const calm = !matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = x => Math.min(1, Math.max(0, x));

  // Product slideshow: all three line up, then each takes the stage in turn, and round again.
  // `at` runs from 0 to 4: the whole part is the slide, the rest is how far along it is to the next.
  // The line-up is slide 3 but comes first, so `turn` counts from it
  const story = $('.story');
  if (!calm) {
    story.classList.add('live');
    const lines = story.querySelectorAll('h2'), actors = story.querySelectorAll('.actor'), drops = story.querySelectorAll('.drop');
    const cast = story.querySelector('.cast'), asks = story.querySelectorAll('.ask'), scenes = [...story.querySelectorAll('.scenes img')];
    const dots = story.querySelectorAll('.dot'), stage = story.querySelector('.stick');
    const N = lines.length, READ = 1500, MOVE = 1100;
    let shown = -1, at = N - 1;
    const wrap = x => ((x % N) + N) % N, turn = x => wrap(x + 1);
    // Where each product stands in each of the four scenes: [x, scale, tilt, lift]
    const poses = () => {
      const W = cast.clientWidth, away = innerWidth, h = actors[0].offsetHeight;
      const [a, b, c] = [...actors].map(el => el.offsetWidth || 1);
      let line;   // the last scene: two shelves on a phone, one row on wider screens
      if (W < 560) {
        const k = Math.min(.7, (W - 16) / a, (W - 24) / (b + c), (cast.clientHeight * .5 - 14) / h), up = h * k / 2 + 6, rise = cast.clientHeight * .1, total = (b + c) * k + 8;
        line = [[0, k, -2, -up - rise], [(b * k - total) / 2, k, 0, up - rise], [(total - c * k) / 2, k, 0, up - rise]];
      } else {
        const sum = a + b + c, k = Math.min(.92, (W - 32) / sum);
        const gap = Math.max(8, Math.min(64, (W - 16 - sum * k) / 2)), half = (sum * k + gap * 2) / 2;
        line = [[a * k / 2 - half, k, -2, 0], [(a + b / 2) * k + gap - half, k, 0, 0], [half - c * k / 2, k, 2, 0]];
      }
      return [
        [[0, 1, -3, 0], [away, .8, 12, 0], [away, .8, 12, 0]],
        [[-away, .8, 0, 0], [0, 1, 2, 0], [away, .8, 12, 0]],
        [[-away, .8, 0, 0], [-away, .8, 0, 0], [0, 1, -2, 0]],
        line
      ];
    };
    const draw = () => {
      at = wrap(at);
      const i = Math.floor(at), t = at % 1, last = i === N - 1, from = poses(), to = from[(i + 1) % N];
      actors.forEach((actor, n) => {
        let [x, k, r, lift] = from[i][n].map((v, m) => mix(v, to[n][m], t));
        if (last && !n) k *= 1 + .14 * Math.sin(t * Math.PI);   // out of the line-up, the box steps up close before it settles
        const arc = from[i][n][0] === to[n][0] ? 0 : Math.sin(t * Math.PI) * cast.clientHeight * .12;   // packs travel on a curve
        const y = lift - arc - actors[0].offsetHeight * (1 - k) * .5;   // keep small packs centred
        actor.style.transform = `translate(calc(-50% + ${x}px), ${y}px) scale(${k}) rotate(${r}deg)`;
      });
      // Each backdrop melts into the next while the camera eases back. The last one melts away to show the first again
      scenes.forEach((img, n) => {
        if (n) img.style.opacity = last ? (n === i ? 1 - t : 0) : clamp(at - n + 1);
        const d = Math.max(-1, Math.min(1, last && !n ? t - 1 : at - n));
        // Closer in on the window, and a little higher on narrow screens, so its sill meets the packs
        img.style.transform = `${n === 2 && innerWidth < 861 ? 'translateY(-5%) ' : ''}scale(${(n === 2 ? 1.3 : 1.07) - .03 * d})`;
      });
      // The balls burst out of the box as it steps up, and scatter as it leaves
      const gone = i ? 1 : t, out = clamp((t - .3) / .7), W = cast.clientWidth, H = cast.clientHeight;
      drops.forEach((d, n) => {
        const ang = n / drops.length * Math.PI * 2 + .4, far = last ? .45 * out + .2 * Math.sin(out * Math.PI) : .45 + gone * .4;
        d.style.transform = `translate(${Math.cos(ang) * W * far}px, ${Math.sin(ang) * H * (far + .08) - H * .4}px) rotate(${last ? (out - 1) * 200 : gone * 160}deg)`;
        d.style.opacity = last ? clamp(out * 5) : Math.min(1, (1 - gone) * 2);
      });
      const scene = Math.round(at) % N;
      if (scene !== shown) {
        shown = scene;
        story.dataset.scene = scene;
        lines.forEach((l, n) => { l.classList.toggle('on', n === scene); l.classList.toggle('was', turn(n) < turn(scene)); });
        asks.forEach((a, n) => { a.classList.toggle('on', n === scene); a.inert = n !== scene; });
        dots.forEach((d, n) => { d.setAttribute('aria-current', n === turn(scene)); d.style.setProperty('--p', +(done && n === turn(scene))); });
      }
    };

    // It moves on by itself while it is on screen, unless paused, held, or someone is about to use its button
    // Once round, it rests on the line-up until someone asks to see it again
    let near = false, looping = false, last = 0, read = 0, left = false, done = false, move, drag;
    const rest = on => { done = on; left = false; story.classList.toggle('done', on); dots.forEach((d, n) => d.style.setProperty('--p', +(on && !n))); };
    const mouse = matchMedia('(hover: hover)').matches;
    const paused = () => document.documentElement.classList.contains('paused');
    const busy = () => story.querySelector(':focus-visible:not(.motion)') || (mouse && story.querySelector('.asks:hover'));
    const go = (to, ms = MOVE) => { move = { from: at, to, ms, t: 0 }; read = 0; };
    const loop = now => {
      const dt = Math.min(now - last, 50);
      last = now;
      if (move) {
        move.t = Math.min(1, move.t + dt / move.ms);
        const t = move.t;
        at = t === 1 ? Math.round(move.to) : mix(move.from, move.to, t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
        if (t === 1) move = null;
        draw();
        if (!move && at !== N - 1) left = true;
        if (!move && left && !done && at === N - 1) { rest(true); settle(); }
      } else if (!done && !drag && !paused() && !busy()) {
        read += dt;
        dots[turn(shown)].style.setProperty('--p', clamp(read / READ));
        if (read >= READ) go(at + 1);
      }
      if ((near && !done) || move) requestAnimationFrame(loop); else looping = false;
    };
    const wake = () => { if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(loop); } };
    new IntersectionObserver(([en]) => {
      if (en.intersectionRatio >= .25) story.classList.add('met');   // the packs land while people are still on their way here
      near = en.intersectionRatio >= .5;
      if (near) wake();
    }, { threshold: [.25, .5] }).observe(stage);
    // The section holds still for a short scroll, so nobody flies past it. Scrolling on brings up the first product, if it is not there yet.
    // Once the round is over, or someone has gone past, the hold is taken away for good and the page scrolls as usual.
    // That waits until the page is at rest, and puts the scroll back by the same amount, so nothing moves on screen
    let seen = false, touching = false, watching = false;
    const release = () => {
      if (story.classList.contains('free') || touching || !(done || seen)) return;
      const r = story.getBoundingClientRect(), used = Math.min(r.height - stage.offsetHeight, Math.max(0, -r.top)), to = scrollY - used, root = document.documentElement;
      root.style.overflowAnchor = 'none';
      story.classList.add('free');
      if (used) scrollTo({ top: to, behavior: 'instant' });   // an exact place: near the end of the page the browser has already moved it up
      setTimeout(() => { root.style.overflowAnchor = ''; }, 100);
    };
    // At rest means the page has stood still for 180ms of drawn frames. A frozen moment doesn't count, or a menu link would be cut short on its way
    const settle = () => {
      if (watching) return;
      watching = true;
      let y = scrollY, then = performance.now(), rested = 0;
      const look = now => {
        rested = scrollY === y ? rested + Math.min(now - then, 20) : 0;
        y = scrollY;
        then = now;
        if (rested < 180) { requestAnimationFrame(look); return; }
        watching = false;
        release();
      };
      requestAnimationFrame(look);
    };
    addEventListener('touchstart', () => { touching = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(type => addEventListener(type, e => { touching = e.touches.length > 0; settle(); }, { passive: true }));
    addEventListener('scroll', () => {
      if (story.classList.contains('free')) return;
      settle();
      const r = story.getBoundingClientRect(), along = -r.top / (r.height - innerHeight);
      if (along >= 1) seen = true;
      if (along > .4 && along < 1 && !move && !left && !done && !drag && !paused() && at === N - 1) { go(at + 1, 800); wake(); }
    }, { passive: true });
    dots.forEach((d, n) => d.addEventListener('click', () => { const by = n - turn(at); if (by) { go(at + by, MOVE + 250 * Math.max(0, Math.abs(by) - 1)); wake(); } }));

    story.querySelector('.again').addEventListener('click', () => {
      if (paused()) motions[0].click();
      rest(false);
      go(turn(at) ? N - 1 : at + 1);   // from the line-up straight into the first product, from anywhere else back to the line-up
      motions[motions.length - 1].focus({ preventScroll: true });
      wake();
    });

    // Or by hand: the slide follows the finger, sideways only, so the page still scrolls
    stage.addEventListener('pointerdown', e => {
      if (e.isPrimary && !e.button && !move && !e.target.closest('a, button')) drag = { x: e.clientX, at, id: e.pointerId };
    });
    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const by = drag.x - e.clientX;
      if (!drag.on) {
        if (Math.abs(by) < 8) return;
        drag.on = true;
        stage.setPointerCapture(e.pointerId);
      }
      drag.by = Math.max(-1, Math.min(1, by / Math.min(innerWidth, 700)));
      at = drag.at + drag.by;
      draw();
    });
    const drop = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { on, by, at: start } = drag;
      drag = null;
      if (!on) return;
      const far = e.type === 'pointerup' && Math.abs(by) > .12 ? Math.sign(by) : 0;
      at = start + by;
      go(start + far, 500);
      wake();
    };
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);
    stage.addEventListener('dragstart', e => e.preventDefault());

    addEventListener('resize', draw);
    story.querySelectorAll('img').forEach(img => img.addEventListener('load', draw));
    draw();
  }

  // Wipe it clean: grime over a clean picture, loosened by Frog and rubbed away by hand
  const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;   // the same dirt every visit
  const grime = (ctx, W, H, img, kind) => {   // returns where the dirt starts, as a share of the height
    const rnd = dice(kind === 'floor' ? 11 : 7), u = Math.max(W, H) / 100;
    const fill = (color, top = 0) => { ctx.fillStyle = color; ctx.fillRect(0, top, W, H - top); };
    const dot = (x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = color; ctx.fill(); };
    const blot = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      dot(x, y, r, g);
    };

    ctx.lineCap = 'round';

    if (kind !== 'floor') {
      fill('#8d826c85');
      for (let i = 0; i < 70; i++) blot(rnd() * W, rnd() * H, u * (3 + rnd() * 11), '#6e5c3c4d');
      for (let i = 0; i < 40; i++) blot(rnd() * W, rnd() * H, u * (2 + rnd() * 6), '#ffffff52');
      ctx.strokeStyle = '#5d4f3747';   // dried drips
      for (let i = 0; i < 18; i++) {
        const x = rnd() * W, y = rnd() * H * .6, bend = () => u * (rnd() - .5) * 4;
        ctx.lineWidth = u * (.3 + rnd() * .8);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + bend(), y + H * .08, x + bend(), y + H * .16, x + bend(), y + H * (.15 + rnd() * .3));
        ctx.stroke();
      }
      for (let i = 0; i < 200; i++) {   // water spots
        dot(rnd() * W, rnd() * H, u * (.15 + rnd() * .7), '#ffffff40');
        ctx.strokeStyle = '#4f452f66';
        ctx.lineWidth = u * .09;
        ctx.stroke();
      }
      ctx.strokeStyle = '#ffffff52';   // finger marks
      ctx.lineWidth = u * .18;
      for (let i = 0; i < 4; i++) {
        const x = W * (.15 + rnd() * .7), y = H * (.2 + rnd() * .6), tilt = rnd() * 3;
        for (let k = 2; k < 9; k++) {
          ctx.beginPath();
          ctx.ellipse(x, y, u * k * .34, u * k * .46, tilt, rnd() * 2, 4 + rnd() * 2);
          ctx.stroke();
        }
      }
      return 0;
    }

    // Mud on the floor; the wall is left alone
    const cover = Math.max(W / img.naturalWidth, H / img.naturalHeight), sy = (img.naturalHeight - H / cover) / 2;
    const floor = (img.naturalHeight * .245 - sy) * cover, deep = H - floor;   // where wall meets floor in the picture
    fill('#8a73507a', floor);
    for (let i = 0; i < 60; i++) blot(rnd() * W, floor + u * 3 + rnd() * (deep - u * 3), u * (2 + rnd() * 6), '#5b421f52');
    ctx.strokeStyle = '#4d361829';   // drag marks
    for (let i = 0; i < 9; i++) {
      const y = floor + deep * (.08 + rnd() * .88), x = rnd() * W * .7;
      ctx.lineWidth = u * (.8 + rnd() * 2.2);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + W * .15, y + (rnd() - .5) * u * 9, x + W * (.2 + rnd() * .2), y + (rnd() - .5) * u * 6);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {   // muddy shoe prints walking in, smaller as they go
      const t = i / 5, size = u * 3.8 * (1.2 - t * .55);
      const x = W * (.14 + t * .66), y = floor + deep * (.82 - t * .64) + (i % 2 ? -1 : 1) * deep * .07;
      for (let k = 0; k < 26; k++) dot(x + (rnd() - .5) * size * 8, y + (rnd() - .5) * size * 4, size * (.04 + rnd() * .14), '#46301499');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size * .68);
      ctx.rotate(1.15 + (i % 2 ? -.16 : .16));
      ctx.fillStyle = '#44290fb8';
      ctx.beginPath();   // sole
      ctx.moveTo(-.55, .25);
      ctx.bezierCurveTo(-1.15, -.7, -.95, -2.3, 0, -2.3);
      ctx.bezierCurveTo(.95, -2.3, 1.15, -.7, .55, .25);
      ctx.quadraticCurveTo(0, .5, -.55, .25);
      ctx.moveTo(-.55, .8);   // heel
      ctx.quadraticCurveTo(0, .6, .55, .8);
      ctx.bezierCurveTo(.9, 1.9, .55, 2.2, 0, 2.2);
      ctx.bezierCurveTo(-.55, 2.2, -.9, 1.9, -.55, .8);
      ctx.fill();
      ctx.strokeStyle = '#b39c7a8c';   // tread
      ctx.lineWidth = .16;
      [-1.55, -.95, -.35, 1.4].forEach(row => {
        ctx.beginPath();
        ctx.moveTo(-.6, row);
        ctx.lineTo(-.2, row + .28);
        ctx.lineTo(.2, row);
        ctx.lineTo(.6, row + .28);
        ctx.stroke();
      });
      ctx.restore();
    }
    for (let i = 0; i < 220; i++) dot(rnd() * W, floor + rnd() * deep, u * (.06 + rnd() * .24), '#3f2c1780');
    return clamp(floor / H);
  };

  const wipe = $('.wipe');
  wipe.querySelectorAll('.board').forEach(board => {
    const img = board.querySelector('img.under'), canvas = board.querySelector('canvas');
    const layer = document.createElement('canvas'), ctx = layer.getContext('2d');   // what wiping rubs away
    const sweep = board.querySelector('.sweep'), cloth = board.querySelector('.cloth'), pail = board.querySelector('.pail.front'), shine = board.querySelector('.shine'), kind = board.closest('.pane').dataset.kind;
    let last = null, painted = '', moves = 0, running = 0, top = 0, finger = 56, was = 0;
    const floor = kind === 'floor';
    const shape = () => `${board.clientWidth}x${board.clientHeight}`;
    const place = (x, y) => {   // the handle, kept inside the picture
      const r = 40, W = board.clientWidth, H = board.clientHeight;
      if (floor) {
        cloth.style.setProperty('--lean', Math.max(-9, Math.min(9, (x - was) * .9)).toFixed(1));   // the strands trail behind
        was = x;
        // The bucket gets out of the way as the mop comes near it
        const near = 70, side = pail.offsetWidth / 2 + near;
        if (board.dataset.phase === 'wet' && y + near > pail.offsetTop && Math.abs(x - pail.offsetLeft - pail.offsetWidth / 2) < side) board.classList.add('near');
      }
      cloth.style.translate = `${Math.min(W - r, Math.max(r, x))}px ${Math.min(H - r, Math.max(r, y))}px`;   // not transform: growing when held would push it off the finger
    };
    const state = clean => {
      board.classList.toggle('clean', clean);
      board.classList.remove('touched', 'auto', 'dip');
      if (!clean) board.classList.remove('near');
      shine.textContent = clean ? 'Sparkling.' : '';
      sweep.textContent = clean ? 'Retry' : floor ? 'Mop it for me' : 'Wipe it for me';
      sweep.disabled = false;
      if (clean) frog.clean();
    };
    const paint = () => {
      const W = board.clientWidth, dpr = Math.min(devicePixelRatio, 1.5);
      if (!W || (img && !img.naturalWidth) || frog.holding) return;
      cancelAnimationFrame(running);
      painted = shape();
      canvas.width = W * dpr;
      canvas.height = board.clientHeight * dpr;
      layer.width = canvas.width;
      layer.height = canvas.height;
      ctx.fillRect(0, 0, layer.width, layer.height);
      top = frog.dirty();
      place(W / 2, board.clientHeight / 2);
      board.style.setProperty('--done', 0);
      state(false);
    };
    // The whole picture, corner to corner: straight lanes on the glass, an S on the floor. In page pixels
    const route = t => {
      const W = board.clientWidth, H = board.clientHeight, lanes = 5;
      if (floor) return [W / 2 + (W / 2 - 48) * Math.cos(t * lanes * Math.PI), H * (top + (1 - top) * (.1 + .82 * t))];
      const lane = Math.min(lanes - 1, Math.floor(t * lanes)), f = t * lanes - lane;
      return [W * (lane % 2 ? 1 - f : f), H * (lane + .5) / lanes];
    };
    const brush = () => Math.max(canvas.width * .15, canvas.width / board.clientWidth * finger);
    const rub = (from, to, width = brush()) => {   // a soft edge round a clear middle
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = '#000';
      [[1, .4], [.7, 1]].forEach(([share, strength]) => {
        ctx.globalAlpha = strength;
        ctx.lineWidth = width * share;
        ctx.beginPath();
        ctx.moveTo(...from);
        ctx.lineTo(...to);
        ctx.stroke();
      });
      ctx.restore();
      frog.rubbed();
    };
    const mostlyClean = () => {
      const probe = Object.assign(document.createElement('canvas'), { width: 40, height: 30 });
      const look = probe.getContext('2d', { willReadFrequently: true });
      look.drawImage(layer, 0, 0, 40, 30);
      const data = look.getImageData(0, 0, 40, 30).data;
      const from = Math.ceil(top * 30) * 40;   // only the dirty part counts
      let clear = 0;
      for (let i = from; i < 1200; i++) if (data[i * 4 + 3] < 60) clear++;
      const done = clear / (1200 - from) / .62;
      board.style.setProperty('--done', Math.min(1, done).toFixed(3));
      return done > 1;
    };
    const at = e => {
      const r = canvas.getBoundingClientRect(), k = canvas.width / r.width;
      return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
    };
    const hold = on => cloth.classList.toggle('held', on);
    const carry = () => { const k = board.clientWidth / canvas.width; place(last[0] * k, last[1] * k); };
    // Grab the handle or the picture itself; both wipe
    [cloth, canvas].forEach(el => {
      el.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button) return;
        cancelAnimationFrame(running);   // a hand on it takes over
        board.classList.remove('auto');
        sweep.disabled = false;
        if (!frog.wet) return frog.spray();   // tapping the dirt works too
        finger = floor ? cloth.firstElementChild.clientWidth : e.pointerType === 'touch' ? 76 : 64;   // a fingertip hides more of the picture
        last = at(e);
        board.classList.add('touched');   // the hint has done its job
        el.setPointerCapture(e.pointerId);
        rub(last, [last[0] + .1, last[1]]);
        hold(true);
        carry();
      });
      el.addEventListener('pointermove', e => {
        if (!last || !e.isPrimary) return;
        const next = at(e);
        rub(last, next);
        last = next;
        carry();
        if (++moves % 6 === 0 && mostlyClean()) { last = null; hold(false); state(true); }
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => el.addEventListener(name, () => {
        if (!last) return;
        last = null;
        hold(false);
        if (mostlyClean()) state(true);
      }));
    });
    const run = () => {
      sweep.disabled = true;
      board.classList.add('touched', 'auto');
      if (floor) finger = cloth.firstElementChild.clientWidth;
      const from = performance.now(), k = canvas.width / board.clientWidth, spread = canvas.height / 5 * 1.5;
      let prev = route(0);
      const step = now => {
        const t = clamp((now - from) / (floor ? 4600 : 900)), next = route(t);
        rub(prev.map(v => v * k), next.map(v => v * k), floor ? brush() : Math.max(brush(), spread));
        prev = next;
        place(...next);
        board.style.setProperty('--done', t);
        if (t < 1) running = requestAnimationFrame(step); else state(true);
      };
      running = requestAnimationFrame(step);
    };
    const frog = window.frogWipe({
      board, canvas, layer, img, kind, grime, calm, start: () => route(0),
      repaint: () => { painted = ''; board.classList.remove('clean'); paint(); },
      ready: () => { if (floor && !calm) run(); }   // the floor mops itself unless someone grabs the mop
    });
    // For anyone who would rather not drag
    sweep.addEventListener('click', () => {
      if (board.classList.contains('clean')) return frog.again();
      if (calm) return state(true);
      run();
    });
    // Height counts too: a stale picture would put the brush away from the finger
    new ResizeObserver(() => { if (board.clientWidth && shape() !== painted) paint(); }).observe(board);
    if (img) img.addEventListener('load', paint);
  });

  const tabs = wipe.querySelectorAll('.tabs button'), panes = wipe.querySelectorAll('.pane');
  const pick = kind => {
    wipe.dataset.kind = kind;
    wipe.querySelector('.how').textContent = wipe.querySelector(`[data-pane="${kind}"]`).dataset.how;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', tab.dataset.pane === kind));
    panes.forEach(pane => { pane.hidden = pane.dataset.kind !== kind; });
  };
  tabs.forEach(tab => tab.addEventListener('click', () => pick(tab.dataset.pane)));
  pick('mirror');

  // Woolens with and without: the divider follows the finger, or the arrow keys through the range
  const versus = $('.versus'), range = versus.querySelector('input');
  const slide = at => { range.value = at; versus.style.setProperty('--at', Math.min(100, Math.max(0, at)).toFixed(2)); labels(); };
  const moths = calm ? [] : [[9, 30, 1], [24, 14, .8], [37, 36, 1.15], [52, 18, .9], [64, 40, .75], [76, 22, 1.1], [90, 36, .9]].map(([x, y, s], n) => {
    const moth = document.createElement('i');
    moth.className = 'moth';
    moth.style.cssText = `left:${x}%;top:${y}%;--s:${s};--n:${n}`;
    moth.innerHTML = '<svg viewBox="0 0 48 36"><g class="wing"><path d="M24 15C18 3 6 1 3 6c-2 5 6 12 20 13z"/><path d="M23 19C13 19 8 26 11 30c4 4 11-1 13-9z"/></g><g class="wing other"><path d="M24 15C30 3 42 1 45 6c2 5-6 12-20 13z"/><path d="M25 19C35 19 40 26 37 30c-4 4-11-1-13-9z"/></g><path class="body" d="M24 11c2 0 3 3 2.600 8S25 29 24 29s-2.200-5-2.600-10S22 11 24 11zM23 12C22 8 20 6 17 5M25 12c1-4 3-6 6-7"/></svg>';
    versus.querySelector('.before').after(moth);
    return { moth, x };
  });
  // The Frog box drops onto the shelf as its spot is uncovered, and three balls roll out from behind it.
  // All of it is cut from the two pictures, so once it has landed it matches the picture underneath exactly
  const PIC = [1280, 610], BOX = 705;   // the picture's size, and the right edge of the box in it
  if (!calm) {
    const pic = (side, cut) => `<image href="assets/scenes/wool-${side}.webp" width="1280" height="610" clip-path="url(#${cut})"/>`;
    const balls = [[727, 533.7, 11.6], [752.8, 536.3, 11.6], [738, 541.7, 12.4]];
    versus.querySelector('.before').insertAdjacentHTML('beforebegin', `<svg class="landing" viewBox="0 0 1280 610" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <filter id="soft"><feGaussianBlur stdDeviation="4"/></filter><mask id="cutSpot" maskUnits="userSpaceOnUse" x="520" y="320" width="280" height="270"><path d="M541 341h170v172h64v52H541z" fill="#fff" filter="url(#soft)"/></mask><clipPath id="cutKnit"><path d="M712 462h24v36h-24z"/></clipPath>
      <clipPath id="cutBox"><path d="M554.700 349.700H700.700L704.900 356V545.500H550.300V356z"/></clipPath>
      ${balls.map(([x, y, r], n) => `<clipPath id="cutBall${n}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>`).join('')}
      <g class="spot"><g mask="url(#cutSpot)"><image href="assets/scenes/wool-without.webp" width="1280" height="610"/></g><g transform="translate(-24)">${pic('with', 'cutKnit')}</g></g>
      ${balls.map((b, n) => `<g class="ball" style="--n:${n}">${pic('with', 'cutBall' + n)}</g>`).join('')}
      <ellipse class="thud" cx="627.500" cy="546" rx="120" ry="16"/>
      <g class="fall">${pic('with', 'cutBox')}</g></svg>`);
  }
  const labels = () => {   // each label only while its own side has room for it
    const W = versus.clientWidth, x = W * range.value / 100, [a, b] = versus.querySelectorAll('.tag');
    a.style.opacity = +(x > a.offsetLeft + a.offsetWidth + 8);
    b.style.opacity = +(x < b.offsetLeft - 8);
    // Each moth takes off as the Frog side nears, and is gone as it arrives. Dragging back brings it in the same way
    const at = +versus.style.getPropertyValue('--at');
    moths.forEach(({ moth, x }) => {
      const room = Math.min(16, 99 - x), go = clamp((x + room - at) / room);
      moth.style.setProperty('--go', go.toFixed(3));
      moth.classList.toggle('gone', go === 1);
    });
    const edge = 50 + (BOX - PIC[0] / 2) * Math.max(W / PIC[0], versus.clientHeight / PIC[1]) / W * 100;
    if (at < edge) versus.classList.add('landed'); else if (at > edge + 2) versus.classList.remove('landed');
  };
  new ResizeObserver(labels).observe(versus);
  // It opens on the moth-eaten side, then crosses to the Frog side by itself. A touch or a key takes over at once
  let showing = 0;
  const mine = () => { cancelAnimationFrame(showing); showing = 0; versus.classList.remove('auto'); versus.classList.add('touched'); };
  if (!calm) {
    slide(100);
    new IntersectionObserver(([en], me) => {
      if (en.isIntersecting) versus.classList.add('arrive');   // the moths fly in while people are still on their way
      if (en.intersectionRatio < .4) return;
      me.disconnect();
      if (versus.classList.contains('touched') || document.documentElement.classList.contains('paused')) return;
      versus.classList.add('auto');
      let from;
      const step = now => {
        from = from || now;
        const t = clamp((now - from - 500) / 2300);
        slide(100 * (1 - t * t * (3 - 2 * t)));
        if (t < 1) { showing = requestAnimationFrame(step); return; }
        versus.classList.remove('auto');
        versus.classList.add('shown');
        versus.querySelector('.divide span').textContent = 'Drag to compare';
      };
      showing = requestAnimationFrame(step);
    }, { threshold: [.1, .4] }).observe(versus);
  }
  const drag = e => { const r = versus.getBoundingClientRect(); mine(); slide((e.clientX - r.left) / r.width * 100); };
  versus.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button) return;
    versus.setPointerCapture(e.pointerId);
    drag(e);
  });
  versus.addEventListener('pointermove', e => { if (versus.hasPointerCapture(e.pointerId)) drag(e); });
  range.addEventListener('input', () => { mine(); slide(range.value); });
})();
