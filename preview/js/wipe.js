// Dirty glass and a dirty floor. One tap puts Frog on, the dirt melts, and a wipe finishes it.
// The glass is the visitor's own camera. It only starts on a tap, and stops when it leaves the screen. Nothing is sent anywhere.
window.frogWipe = ({ board, canvas, layer, img, kind, grime, calm, repaint }) => {
  const $ = s => board.querySelector(s);
  const video = $('video'), pour = kind === 'floor', bottle = $('.trigger'), mouth = $('.mouth'), say = $('.shine');
  const sheet = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const [dirt, dirtCtx] = sheet(), [foam, foamCtx] = sheet(), [tiny, tinyCtx] = sheet(), view = canvas.getContext('2d');
  const LAST = pour ? 3000 : 2600, BITES = 8, flat = pour ? .45 : 1;   // a floor is seen at a slant, so its puddles are flat
  let stream = null, facing = 'user', haze = 1, raf = 0, top = 0, drops = [], drips = [], began = 0, before = 0;

  const phase = name => { board.dataset.phase = name; };
  const is = name => board.dataset.phase === name;

  // A soft round stamp, drawn once and reused: far cheaper than a new gradient per drop
  const [stamp, stampCtx] = sheet();
  stamp.width = stamp.height = 64;
  const soft = stampCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  [[0, 1], [.25, .82], [.5, .42], [.7, .16], [.85, .04], [1, 0]].forEach(([at, a]) => soft.addColorStop(at, `rgba(255,255,255,${a})`));
  stampCtx.fillStyle = soft;
  stampCtx.fillRect(0, 0, 64, 64);

  // The camera, cropped to fill a box and flipped like a real mirror
  const flipped = () => facing === 'user';
  const see = (ctx, W, H) => {
    const k = Math.max(W / video.videoWidth, H / video.videoHeight), w = video.videoWidth * k, h = video.videoHeight * k;
    ctx.save();
    if (flipped()) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, (W - w) / 2, (H - h) / 2, w, h);
    ctx.restore();
  };

  const nozzle = () => {
    const b = board.getBoundingClientRect(), r = mouth.getBoundingClientRect(), k = canvas.width / b.width;
    return [(r.left - b.left) * k, (r.top - b.top) * k];
  };

  const draw = now => {
    const W = canvas.width, H = canvas.height;
    view.globalCompositeOperation = 'source-over';
    view.clearRect(0, 0, W, H);
    if (pour) {   // the clean floor is the picture underneath
    } else if (stream && video.videoWidth) {   // out of focus behind the dirt: shrink it, then stretch it back
      see(tinyCtx, tiny.width, tiny.height);
      view.globalAlpha = haze;
      view.drawImage(tiny, 0, 0, W, H);
      view.globalAlpha = 1;
    } else {
      const g = view.createLinearGradient(0, 0, W, H);
      ['#dfe6ea', '#f6f8f9', '#cfd8dd', '#eef2f4'].forEach((c, i) => g.addColorStop(i / 3, c));
      view.fillStyle = g;
      view.fillRect(0, 0, W, H);
    }
    view.drawImage(dirt, 0, 0);
    view.drawImage(foam, 0, 0);
    view.globalCompositeOperation = 'destination-in';   // only where nobody has wiped yet
    view.drawImage(layer, 0, 0);
    view.globalCompositeOperation = 'source-over';
    if (is('spraying')) work(now, W, H);
  };

  // Where the liquid lands, and when. Three squeezes down the glass, or one puddle spreading over the floor
  const aim = () => {
    const W = canvas.width, H = canvas.height, cols = pour ? 11 : 8, rows = pour ? 7 : 6, from = top * H, deep = H - from, jitter = () => (Math.random() - .5) * .8;
    drops = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c + .5 + jitter()) / cols * W, y = from + (r + .5 + jitter()) / rows * deep;
      const at = pour ? 560 + Math.hypot(x - W * .6, (y - from - deep * .62) / flat) / Math.hypot(W * .6, deep * .62 / flat) * 1350 : Math.floor(r / 2) * 480 + 60 + Math.random() * 260;
      drops.push({ x, y, at, landed: false, bites: 0 });
    }
    drips = pour ? [] : Array.from({ length: 13 }, (_, n) => ({ x: (n + .2 + Math.random() * .6) / 13 * W, y: H * (.04 + Math.random() * .55), end: H * (.45 + Math.random() * .6), v: H * (.18 + Math.random() * .4), w: .3 + Math.random() * .4, at: 420 + Math.random() * 1000 }));
  };
  const put = (ctx, x, y, r) => ctx.drawImage(stamp, x - r, y - r * flat, r * 2, r * 2 * flat);
  const melt = (x, y, r, strength) => {
    dirtCtx.globalCompositeOperation = 'destination-out';
    dirtCtx.globalAlpha = strength;
    put(dirtCtx, x, y, r);
  };
  const suds = (x, y, u) => {
    foamCtx.save();
    foamCtx.beginPath();
    foamCtx.rect(0, top * canvas.height, canvas.width, canvas.height);   // never on the wall
    foamCtx.clip();
    foamCtx.globalAlpha = pour ? .36 : .26;
    put(foamCtx, x, y, u * 13);   // a thin wet film, wide enough to join up with its neighbours
    foamCtx.globalAlpha = 1;
    for (let i = 0; i < 46; i++) {   // fine droplets, a few of them fat
      const a = Math.random() * 7, d = Math.sqrt(Math.random()) * u * 10, s = u * (.08 + Math.pow(Math.random(), 4) * .7), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * flat;
      const round = (dx, dy, r, a0 = 0, a1 = 7) => { foamCtx.beginPath(); foamCtx.ellipse(px + dx, py + dy * flat, r, r * (pour ? .7 : 1), 0, a0, a1); };
      round(0, 0, s);
      foamCtx.fillStyle = '#ffffff8c';
      foamCtx.fill();
      if (s < u * .3) continue;
      round(0, 0, s * .86, .3, 2.4);   // shade and shine, so it reads as water
      foamCtx.strokeStyle = '#4a5a664d';
      foamCtx.lineWidth = s * .22;
      foamCtx.stroke();
      round(-s * .32, -s * .34, s * .24);
      foamCtx.fillStyle = '#fff';
      foamCtx.fill();
    }
    foamCtx.restore();
  };
  const mist = (t, W, H, u, nx, ny) => {   // the jet: a cone from the nozzle, three times
    const squeeze = Math.floor(t / 480), puff = t % 480;
    if (squeeze > 2 || puff > 330) return;
    const cx = W * .42, cy = H * (squeeze + .5) / 3, thick = 1 - puff / 330;
    for (let i = 0; i < 44; i++) {
      const f = Math.pow(Math.random(), .8), wide = f * H * .3, r = u * (.7 + f * 6);
      view.globalAlpha = (.5 - f * .34) * (.35 + thick * .65);
      put(view, nx + (cx - nx) * f + (Math.random() - .5) * wide, ny + (cy - ny) * f + (Math.random() - .5) * wide, r);
    }
    view.globalAlpha = 1;
  };
  const flow = (t, W, H, u, nx, ny) => {   // the pour: a white ribbon, thinner as it falls
    const down = Math.min(1, (t - 420) / 200), dry = Math.max(0, (t - 1750) / 250);
    if (down <= 0 || dry >= 1) return;
    const ex = nx - W * .035, ey = Math.max(ny + H * .12, H * (top + (1 - top) * .66)), sway = Math.sin(t / 70) * u * .25;
    const on = f => [nx + (ex - nx) * Math.sqrt(f) + sway * f, ny + (ey - ny) * f];
    view.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const f = i / 24, g = (i + 1.2) / 24;
      if (g > down * 1.05 || f < dry) continue;
      [['#aebcb6', 3], ['#fff', 2.4]].forEach(([color, w]) => {
        view.strokeStyle = color;
        view.lineWidth = u * w * (1 - f * .45);
        view.beginPath();
        view.moveTo(...on(f));
        view.lineTo(...on(g));
        view.stroke();
      });
    }
    if (down === 1) for (let i = 0; i < 12; i++) {   // splashes where it lands
      const a = Math.random() * 7, d = u * (1 + Math.random() * 4);
      view.beginPath();
      view.arc(ex + Math.cos(a) * d, ey + Math.sin(a) * d * flat - Math.random() * u * 2, u * (.15 + Math.random() * .4), 0, 7);
      view.fillStyle = '#ffffffe6';
      view.fill();
    }
  };
  const work = (now, W, H) => {
    const t = now - began, dt = Math.min(64, now - before), u = Math.max(W, H) / 100, [nx, ny] = nozzle();
    before = now;
    haze = 1 - .45 * Math.min(1, t / LAST);
    (pour ? flow : mist)(t, W, H, u, nx, ny);
    drops.forEach(d => {
      const age = t - d.at - 170;
      if (age < -170) return;
      if (age < 0) {   // still in the air
        if (pour) return;
        const fly = 1 + age / 170;
        view.globalAlpha = .85 - fly * .4;
        put(view, nx + (d.x - nx) * fly, ny + (d.y - ny) * fly, u * (.6 + fly * 2.4));
        view.globalAlpha = 1;
        return;
      }
      if (!d.landed) { d.landed = true; suds(d.x, d.y, u); }
      // A few firm bites, not a faint one every frame: those round off and leave hard rings
      while (d.bites < BITES && age > d.bites * 105) { d.bites++; melt(d.x, d.y, u * 16, .17); }
    });
    foamCtx.lineCap = 'round';
    drips.forEach(d => {
      if (t < d.at || d.y > d.end) return;
      const slow = .25 + Math.abs(Math.sin(t / 260 + d.x)), y = d.y + d.v * dt / 1000 * slow * 1.6;   // runs, catches, runs on
      foamCtx.strokeStyle = '#ffffff4d';
      foamCtx.lineWidth = u * d.w;
      foamCtx.beginPath();
      foamCtx.moveTo(d.x, d.y);
      foamCtx.lineTo(d.x, y);
      foamCtx.stroke();
      melt(d.x, y, u * 1.5, .3);
      d.y = y;
      if (y > d.end) {   // the bead at the end of the run
        foamCtx.beginPath();
        foamCtx.ellipse(d.x, y, u * d.w * .9, u * d.w * 1.3, 0, 0, 7);
        foamCtx.fillStyle = '#ffffffb3';
        foamCtx.fill();
      }
    });
    if (t > LAST) ready();
  };
  const ready = () => {
    phase('wet');
    say.textContent = 'Now wipe it clean.';
    if (!stream) draw(0);
  };
  const spray = () => {
    if (!is('dirty')) return;
    aim();
    if (calm) {   // the same result without the show
      const u = Math.max(canvas.width, canvas.height) / 100;
      drops.forEach(d => { melt(d.x, d.y, u * 16, .75); suds(d.x, d.y, u); });
      haze = .55;
      return ready();
    }
    began = before = performance.now();
    phase('spraying');
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  };
  bottle.addEventListener('click', spray);

  // The camera needs every frame; the floor only moves while the liquid does
  const loop = now => {
    if (!(stream ? /dirty|spraying|wet/ : /spraying/).test(board.dataset.phase)) return;
    raf = requestAnimationFrame(loop);
    draw(now);
  };

  // A fresh coat of dirt
  const dirty = () => {
    const W = canvas.width, H = canvas.height;
    [dirt, foam].forEach(c => { c.width = W; c.height = H; });
    tiny.width = 26;
    tiny.height = Math.max(1, Math.round(26 * H / W));
    top = grime(dirtCtx, W, H, img, kind);
    haze = 1;
    phase(stream || pour ? 'dirty' : 'off');
    cancelAnimationFrame(raf);
    draw(0);
    if (stream) raf = requestAnimationFrame(loop);
    return top;
  };
  const kit = {
    dirty, spray,
    get wet() { return is('wet'); },
    holding: false,   // a picture is on show: leave it be
    rubbed() { if (!stream) draw(0); },
    clean() { phase('clean'); },
    again: repaint
  };
  if (!video) return kit;

  // From here on, only the mirror: its camera and its picture
  const go = $('.go'), note = $('.note'), flip = $('.flip'), shot = $('.shot'), promise = note.textContent;
  let seen = false, picture = null;
  let cancel = () => {};   // lets go of a start that is still under way
  const hang = () => {   // hang up the camera
    cancel();
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    video.srcObject = null;
  };
  const off = () => { hang(); note.textContent = promise; repaint(); };
  const trouble = {
    NotAllowedError: 'The camera is blocked. Allow it in your browser’s settings for this site, or clean the floor instead.',
    NotFoundError: 'No camera found on this device. Clean the floor instead.',
    NotReadableError: 'Another app is using the camera. Close it, then try again.',
    Unsupported: 'This browser can’t open the camera. Try Chrome or Safari, or clean the floor instead.'
  };
  const gone = () => !seen || document.hidden;
  const open = async () => {   // false if they left while the browser was asking
    hang();
    const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } } });
    if (gone()) { got.getTracks().forEach(t => t.stop()); return false; }
    stream = got;
    video.srcObject = got;
    await new Promise((yes, no) => {
      cancel = () => no(new DOMException('', 'AbortError'));
      got.getVideoTracks()[0].addEventListener('ended', () => {
        cancel();
        if (stream === got && !is('asking')) off();
      });
      video.play().then(yes, no);
    });
    return true;
  };
  const on = async () => {
    hang();
    dropPicture();
    phase('asking');
    note.textContent = 'Tap Allow when your browser asks.';
    go.disabled = true;
    try {
      if (!navigator.mediaDevices) throw Object.assign(new Error(), { name: 'Unsupported' });
      // A cold camera can drop out before the first frame, so it gets a moment and a second go
      if (!await open().catch(async e => {
        if (e.name !== 'AbortError') throw e;
        await new Promise(r => setTimeout(r, 600));
        return !gone() && open();
      })) { phase('off'); note.textContent = promise; return; }
      video.classList.toggle('back', !flipped());
      const cameras = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      flip.hidden = cameras.length < 2;
      note.textContent = promise;
      repaint();
      bottle.focus({ preventScroll: true });
    } catch (e) {
      hang();
      phase('off');
      note.textContent = trouble[e.name] || 'The camera didn’t start. Try again, or clean the floor instead.';
    } finally {
      go.disabled = false;
    }
  };
  go.addEventListener('click', on);
  $('.off').addEventListener('click', () => { off(); go.focus({ preventScroll: true }); });
  flip.addEventListener('click', () => { facing = flipped() ? 'environment' : 'user'; on(); });
  const leave = () => { if (stream) off(); };
  new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (!seen) leave(); }).observe(board);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });

  // A picture to keep: what the mirror shows, with the real packs beside it. Made and kept on the device
  const dropPicture = () => {
    if (picture) URL.revokeObjectURL(picture.url);
    picture = null;
    shot.removeAttribute('src');
  };
  const snap = async () => {
    const tall = video.videoHeight > video.videoWidth, W = tall ? 1080 : 1350, H = tall ? 1350 : 1080, band = 168;
    const [c, ctx] = sheet();
    c.width = W;
    c.height = H;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H - band);
    ctx.clip();
    see(ctx, W, H - band);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, H - band, W, band);
    ctx.fillStyle = '#b80f18';
    ctx.fillRect(0, H - band, W, 8);
    const load = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
    const [logo, can, bottleImg] = await Promise.all(['assets/logo.svg', 'assets/photos/glass-can-s.webp', 'assets/photos/glass-spray-s.webp'].map(load));
    ctx.drawImage(logo, 44, H - band + 40, 260, 97);
    ctx.fillStyle = '#1d1d1f';
    ctx.font = '600 40px Poppins, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('Wiped clean with Frog', 340, H - band / 2 + 4);
    ctx.shadowColor = '#1d1d1f59';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(can, W - 330, H - 330, 371 * 310 / 640, 310);
    ctx.drawImage(bottleImg, W - 140, H - 300, 230 * 280 / 640, 280);
    const blob = await new Promise(done => c.toBlob(done, 'image/jpeg', .9));
    dropPicture();
    picture = { url: URL.createObjectURL(blob), file: new File([blob], 'frog-mirror.jpg', { type: 'image/jpeg' }) };
    shot.src = picture.url;
    phase('shot');
    hang();
    const can2 = navigator.canShare && navigator.canShare({ files: [picture.file] });
    $('.share').hidden = !can2;
    $(can2 ? '.share' : '.save').focus({ preventScroll: true });
  };
  $('.snap').addEventListener('click', e => {
    const b = e.currentTarget;
    b.disabled = true;
    snap().catch(() => { say.textContent = 'That didn’t work. Try again.'; }).finally(() => { b.disabled = false; });
  });
  $('.save').addEventListener('click', () => {
    if (picture) Object.assign(document.createElement('a'), { href: picture.url, download: 'frog-mirror.jpg' }).click();
  });
  $('.share').addEventListener('click', () => {
    const page = document.querySelector('link[rel="canonical"]').href;
    if (picture) navigator.share({ files: [picture.file], text: `I wiped the mirror clean with Frog. Try yours: ${page}#wipe` }).catch(() => {});   // closing the share sheet is not an error
  });

  return Object.defineProperties(kit, {
    holding: { get: () => is('shot') },
    again: { value: () => { if (stream) repaint(); else on(); } }
  });
};
