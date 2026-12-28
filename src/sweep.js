/* ============================== THE RECORD SCENE ==============================
   Buying a record plays the opening shot of the film with that record in it: low over the grooves, up to its label, then away.
   Added to the crate: the whole record shrinks into its line in the crate. Buy now: the shot covers the wait for the checkout
   page and the record keeps turning until that page arrives.
   The shot is one film with an empty label (Blender: pastforward-3d/addscene). Its left half has a black label, its right half
   only the light falling on a white one; the album is laid on the label here, so every record works, new ones too.
   A row of squares under the picture carries the frame number, so the label can never slip against the film.
   It never makes anyone wait: not loaded yet, reduced motion, data saver or an old browser means the shop just carries on. */
const SWEEP_LABELS = new Set('__SWEEP_LABELS__'.split(','));   // records with a large label picture in brand/scene/labels (filled in by build.py); the rest use the shop's own
const SWEEP_LABEL = s => SWEEP_LABELS.has(s) ? `/photos/scene/labels/${s}.webp` : '';
/* the whole film is fetched before it counts as ready, so it can never stall half way */
const sweepSrc = k => async () => { const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r; };
  const [f, c] = await Promise.all([get(`/photos/scene/${k}.mp4`).then(r => r.blob()), get(`/photos/scene/${k}.json`).then(r => r.json())]); return { video: URL.createObjectURL(f), cam: c }; };
const SWEEP_SRC = { p: sweepSrc('p'), l: sweepSrc('l') };
const Sweep = (() => {
  const VS = `#version 300 es
  precision highp float; in vec2 a; out vec2 p; flat out mat3 M; flat out float F; uniform sampler2D V, C; uniform vec2 bar; uniform float n;
  void main(){ float id=0.; for(int i=0;i<8;i++){ float b=step(.5,textureLod(V,vec2((float(i)+.5)*bar.x,bar.y),0.).g); id+=b*exp2(float(i)); }
    int r=int(clamp(id-1.,0.,n-1.)); vec4 x=texelFetch(C,ivec2(0,r),0),y=texelFetch(C,ivec2(1,r),0),z=texelFetch(C,ivec2(2,r),0);
    M=mat3(x.x,x.w,y.z, x.y,y.x,y.w, x.z,y.y,z.x); F=z.y; p=a; gl_Position=vec4(a.x,-a.y,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 p; flat in mat3 M; flat in float F; out vec4 o; uniform sampler2D V, A; uniform vec2 fit, h; uniform float ap, spin, ph, on;
  vec2 lab(vec2 q){ vec3 m=M*vec3(q,1.); vec2 k=m.xy/m.z; float c=cos(spin),s=sin(spin); k=mat2(c,-s,s,c)*k*.99699; float l=length(k); k*=min(1.,.4935/max(l,1e-4)); return vec2(.5+k.x,.5-k.y); }
  vec3 lit(vec3 c){ return c*c*(3.314+c*(-3.101+c*.787)); }   // how the film's own contrast treats a printed colour, measured in Blender (fit.py)
  void main(){ vec2 q=p*fit, u=q*.5+.5; if(max(abs(q.x),abs(q.y))>1.){ o=vec4(0,0,0,1); return; } float y=u.y*ph; vec3 b=texture(V,vec2(u.x*.4988+.0006,y)).rgb, w=texture(V,vec2(u.x*.4988+.5006,y)).rgb;
    vec2 g=lab(q), dx=dFdx(g), dy=dFdy(g); vec3 c=b;
    if(max(w.r,max(w.g,w.b))>.012 && on>0.){ float iz=(M*vec3(q,1.)).z, r=ap*abs(iz-F); vec2 rr=vec2(r/h.x,r/h.y); float px=r/h.x/max(length(dFdx(q)),1e-5), k=max(1.,px*.55); vec3 t=vec3(0.); float N=px>.8?14.:1.;
      for(float i=0.;i<N;i++){ float e=sqrt((i+.5)/N)*step(1.5,N), f=i*2.39996; t+=lit(textureGrad(A,lab(q+rr*e*vec2(cos(f),sin(f))),dx*k,dy*k).rgb); }
      c=b+w*(t/N)*on; }
    o=vec4(c,1.); }`;
  const cv = () => { try { return document.createElement('canvas'); } catch (e) { return null; } };
  let ok = null, set = {}, busy = null, once = false; const art = new Map();
  const able = () => { if (!cleanUrls()) return false; if (ok === null) { const c = cv(), g = c && c.getContext('webgl2'); ok = !!g; if (g) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } } return ok && !RM() && !(navigator.connection && navigator.connection.saveData); };
  const shape = () => innerWidth / innerHeight < .9 ? 'p' : 'l';
  /* everything one shape needs, made once and kept */
  function make(k) {
    if (set[k]) return set[k].wait; const s = set[k] = { k };
    return s.wait = (async () => {
      const src = await SWEEP_SRC[k](); s.cam = src.cam; const v = s.v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.src = src.video;
      const el = s.el = document.createElement('div'); el.className = 'sweep'; el.setAttribute('aria-hidden', 'true'); el.hidden = true; el.innerHTML = '<div class="sweep__bg"></div><canvas></canvas><div class="sweep__t"><b></b><i></i></div>'; v.className = 'sweep__v'; el.append(v); document.body.append(el);
      const c = s.c = el.querySelector('canvas'), g = s.g = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      const sh = (t, x) => { const q = g.createShader(t); g.shaderSource(q, x); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(q)); return q; };
      const pr = s.pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr)); g.useProgram(pr);
      const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); const l = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
      const tx = (u, f) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); return t; };
      s.tv = tx(0, g.LINEAR); s.tc = tx(1, g.NEAREST); const R = s.cam.rows, d = new Float32Array(R.length * 12); R.forEach((r, i) => d.set(r, i * 12)); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, 3, R.length, 0, g.RGBA, g.FLOAT, d);
      s.ta = tx(2, g.LINEAR); s.u = n => g.getUniformLocation(pr, n); g.uniform1i(s.u('V'), 0); g.uniform1i(s.u('C'), 1); g.uniform1i(s.u('A'), 2); g.uniform1f(s.u('n'), R.length); g.uniform1f(s.u('ap'), s.cam.ap); g.uniform2f(s.u('h'), s.cam.hw, s.cam.hh);
      c.addEventListener('webglcontextlost', () => { el.remove(); delete set[k]; });
      await new Promise((res, rej) => { if (v.readyState >= 4) return res(); v.addEventListener('canplaythrough', res, { once: true }); v.addEventListener('loadedmetadata', () => setTimeout(res, 900), { once: true });   // iPhones may not say "ready" before the first play
        v.addEventListener('error', () => rej(new Error('film')), { once: true }); v.load(); });
      try { await v.play(); v.pause(); v.currentTime = 0; } catch (e) {}   // one silent start wakes the decoder, so the first tap shows a picture at once
      const H = v.videoHeight, W = v.videoWidth, pic = H - 16; s.ar = (W / 2) / pic; g.uniform1f(s.u('ph'), pic / H); g.uniform2f(s.u('bar'), 32 / W, (H - 8) / H); s.ready = true; return s;
    })().catch(e => { if (s.el) s.el.remove(); s.failed = true; });
  }
  function label(slug) {
    if (!art.has(slug)) { const o = { }; art.set(slug, o); const im = new Image(); im.decoding = 'async'; o.wait = new Promise(r => { im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { o.im = im; r(); }); }; im.onerror = () => { if (!o.second) { o.second = 1; im.src = imgSrc(variant(bySlug[slug], 'vinyl').image, true); } else r(); }; }); im.src = SWEEP_LABEL(slug) || imgSrc(variant(bySlug[slug], 'vinyl').image, true); }
    return art.get(slug);
  }
  const prepare = slug => { if (!able()) return; make(shape()); if (slug && bySlug[slug] && variant(bySlug[slug], 'vinyl')) label(slug); };
  const can = (slug, from) => { if (!able() || !bySlug[slug] || !variant(bySlug[slug], 'vinyl')) return false; const s = set[shape()], o = label(slug); if (!o.im && from) { const c = from.closest('.card,.ag'), i = c && c.querySelector('.record__art'); if (i && i.complete && i.naturalWidth) o.im = i; } return able() && !busy && !document.hidden && !!(s && s.ready) && !!o.im; };
  function put(s, im) { const g = s.g; g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, s.ta); const m = Math.min(1024, g.getParameter(g.MAX_TEXTURE_SIZE)); const c = cv(); c.width = c.height = m; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const w = im.naturalWidth, h = im.naturalHeight, q = Math.min(w, h); x.drawImage(im, (w - q) / 2, (h - q) / 2, q, q, 0, 0, m, m);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const e = g.getExtension('EXT_texture_filter_anisotropic'); if (e) g.texParameteri(g.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  /* play({slug, wait}) : wait = stay on the turning record (checkout is opening). land() gives the place in the page to shrink into */
  function play(o) {
    const s = set[shape()], { el, c, g, v, cam } = s, p = bySlug[o.slug], hold = cam.hold / cam.fps, last = (cam.n - 1) / cam.fps; let raf = 0, over = false, turn = 0, prev = 0, w1 = 0, opened = false, quick = false, seen = 0; const born = performance.now();
    put(s, label(o.slug).im); el.hidden = false; el.className = 'sweep sweep--' + s.k; el.querySelector('b').textContent = albumText(p); el.querySelector('i').textContent = o.wait ? 'Opening checkout' : 'Added to your crate';
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2), W = el.clientWidth, H = el.clientHeight, a = W / H; c.width = Math.round(W * d); c.height = Math.round(H * d); g.viewport(0, 0, c.width, c.height); s.fit = a > s.ar ? [1, s.ar / a] : [a / s.ar, 1]; g.uniform2f(s.u('fit'), s.fit[0], s.fit[1]); }; size(); addEventListener('resize', size);
    g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); c.getAnimations && c.getAnimations().forEach(a => a.cancel()); c.style.clipPath = ''; c.style.opacity = ''; if (v.currentTime > .01) v.currentTime = 0;
    const open = () => { if (!opened) { opened = true; if (o.open) o.open(); } };
    const draw = now => { raf = requestAnimationFrame(draw); const dt = Math.min(.05, (now - (prev || now)) / 1000); prev = now; if (v.readyState < 2 || v.seeking) { if (!seen && now - born > 700) { if (o.wait) api.stop(); else { quick = true; land(); } } return; } seen++; const t = v.currentTime;   // no picture after 0.7 s: carry on without it
      if (o.wait && t >= hold) { if (!v.paused) v.pause(); w1 = Math.min(1, w1 + dt / 1.4); turn -= dt * 3.49 * w1 * w1; g.uniform1f(s.u('spin'), turn); }      // up to 33 turns a minute
      else { const a = Math.max(0, hold - t); g.uniform1f(s.u('spin'), a * a * .62 + a * .10); }
      if (!o.wait && t >= hold) open(); el.classList.toggle('is-title', t > hold - .55 && (o.wait || t < hold + .16));
      g.uniform1f(s.u('on'), 1); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, s.tv); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      if (!o.wait && (t >= last - .02 || v.ended)) land(); };
    const tidy = () => { cancelAnimationFrame(raf); clearTimeout(guard); removeEventListener('resize', size); removeEventListener('keydown', key, true); el.hidden = true; el.classList.remove('is-title', 'is-out'); v.pause(); try { v.currentTime = 0; } catch (e) {} busy = null; };
    /* the whole record, seen from straight above, goes on shrinking into its place in the page */
    const land = () => { if (over) return; over = true; cancelAnimationFrame(raf); open(); const to = o.land && o.land(), W = el.clientWidth, H = el.clientHeight, R = 1.512 / (s.k === 'p' ? 6.55 : 5.25), rad = s.k === 'p' ? R / cam.hw / s.fit[0] * W / 2 : R / cam.hh / s.fit[1] * H / 2;
      if (quick || !to || !c.animate) { el.classList.add('is-out'); if (to && to.done) to.done(); setTimeout(tidy, 260); return; }
      const r = to.el.getBoundingClientRect(), k = r.width / 2 / rad, x = r.left + r.width / 2 - W / 2, y = r.top + r.height / 2 - H / 2; el.classList.add('is-out'); c.style.clipPath = `circle(${rad.toFixed(1)}px at 50% 50%)`; to.start && to.start();
      c.animate([{ transform: 'none' }, { transform: `translate(${x}px,${y}px) scale(${k})` }], { duration: 560, easing: 'cubic-bezier(.22,.7,.16,1)', fill: 'forwards' }).finished.then(() => { to.done && to.done(); return c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished; }).catch(() => {}).then(() => { c.getAnimations().forEach(a => a.cancel()); tidy(); }); };
    const skip = () => { if (over || o.wait) return; quick = true; land(); }, key = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); skip(); } };
    addEventListener('keydown', key, true); el.onclick = skip; const guard = setTimeout(() => { if (o.wait) { api.stop(); } else skip(); }, o.wait ? 9000 : 5000);
    busy = { stop() { if (over) return; over = true; el.classList.add('is-out'); el.querySelector('canvas').style.opacity = 0; setTimeout(tidy, 260); } };
    requestAnimationFrame(() => el.classList.add('is-on')); const pl = v.play(); if (pl && pl.catch) pl.catch(() => { quick = true; if (o.wait) api.stop(); else land(); }); raf = requestAnimationFrame(draw); return true;
  }
  const api = { prepare, can, play, make, label, stop() { if (busy) busy.stop(); }, get busy() { return !!busy; }, first() { if (once) return false; try { if (sessionStorage.getItem('pf_scene')) return false; sessionStorage.setItem('pf_scene', '1'); } catch (e) {} once = true; return true; } };
  addEventListener('pageshow', e => { if (e.persisted) api.stop(); });
  return api;
})();
/* where the record lands: its line in the crate, or the bag when the crate stays shut */
function sweepLanding(slug, crate) {
  const i = crate ? cart.findIndex(l => l.slug === slug && l.format === 'vinyl') : -1, line = i < 0 ? null : $$('#drawerbody .line')[i], rec = line && line.querySelector('.record');
  if (rec) { line.scrollIntoView({ block: 'nearest' }); return { el: rec, start() { rec.style.visibility = 'hidden'; }, done() { rec.style.visibility = ''; } }; }
  const bag = $('#cartbtn svg'); return bag ? { el: bag } : null;
}
/* load it late: on a record's own page once that page has settled, anywhere else only after the visitor has touched or scrolled a page that sells records */
function sweepLater(slug) {
  const go = () => { const f = () => Sweep.prepare(slug); if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 4000 }); else setTimeout(f, 600); };
  if (document.readyState === 'complete') setTimeout(go, 700); else addEventListener('load', () => setTimeout(go, 700), { once: true });
}
function initSweep() {
  const wake = () => { if (!$('[data-add$="|vinyl"]')) return; ['pointerdown', 'scroll'].forEach(t => removeEventListener(t, wake, true)); sweepLater(); };
  ['pointerdown', 'scroll'].forEach(t => addEventListener(t, wake, { capture: true, passive: true }));
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-add$="|vinyl"]'); if (b) Sweep.prepare(b.dataset.add.split('|')[0]); }, { capture: true, passive: true });
}
