/* ============================== THE SKY ==============================
   Fireworks, worked out on the graphics chip. Every spark is a thin ribbon laid along the path it has just
   flown: thrown out hard, held back by the air, pulled down by its own weight. The chip solves that for any
   moment, so the page only says where and when a shell goes off, and it stays smooth on a phone.
   Light carries its own strength as opacity: Safari shows nothing at all for colour without any.
   Shells:  'record'  gold rings, with an album cover drawn in sparks where the label would be
            'willow'  long gold threads that hang and weep    'peony'  a round ball that turns colour
            'wheel'   a sparkler taken once round a circle     'pop'    a small burst for a small moment
   nySky(canvas, { city }) → { launch, burst, fit, start, stop, end }. With `city` it stands behind the skyline in
   brand/newyear/city.webp, lights it up and shows again in the water. */
function nySky(canvas, o = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const phone = innerWidth < 700, SEG = 9, TAU = Math.PI * 2;
  const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); return h; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('link ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u, a: k => gl.getAttribLocation(p, k) }; };
  let S, Q;
  try {
    /* d: direction and speed (or place on the wheel), r: two dice, s: along the ribbon 0..1 and which side.
       kind 0 ball, 1 ring, 2 cover, 3 wheel, 4 rocket */
    S = prog(`attribute vec3 d;attribute vec3 r;attribute vec2 s;
      uniform vec2 view,at;uniform float t,size,drag,fall,life,tail,thick,kind,flip,horizon,dpr;uniform vec2 from;varying float side,hot,fade,cut;varying vec2 art,grain;varying float die,along;uniform float soft;
      vec3 path(float q){                                              // where a spark is, q seconds after it was thrown
        if(kind>3.5){float k=clamp(q/life,0.,1.);float e=1.-pow(1.-k,2.2);vec2 p=mix(from,at,e);p.x+=sin(k*9.)*2.*(1.-k);return vec3(p,0.);}
        if(kind>2.5){float b=d.x*life*.62;float a=d.x*6.2832-1.5708;vec2 n=vec2(cos(a),sin(a)),g=vec2(-n.y,n.x);float w=max(0.,q-b);float e=(1.-exp(-4.5*w))/4.5;vec2 v=(g*(.7+r.x*.9)+n*(r.y*1.1-.18))*size*1.5;return vec3(at+n*size+v*e+vec2(0.,fall*w*w*.5),0.);}
        float e=(1.-exp(-drag*q))/drag;vec3 v=d*size*drag;float g=fall*(q/drag-e/drag);return vec3(at.x+v.x*e,at.y+v.y*e+g,v.z*e);}
      void main(){float b=kind>2.5&&kind<3.5?d.x*life*.62:0.;float own=kind>2.5&&kind<3.5?(.28+.5*r.y):life*(.72+.28*r.x);float q=t-b;float age=clamp(q/own,0.,1.);
        float back=min(max(0.,kind>2.5&&kind<3.5?q:t),tail*(.55+.45*r.x))*s.x;if(kind>1.5&&kind<2.5)back=0.;float now=min(t,b+own);vec3 a=path(max(b,now-back)),z=path(max(b,now-back-.012));
        vec2 dir=a.xy-z.xy;float l=length(dir);dir=l>.02?dir/l:normalize(d.xy+vec2(.0001,.001));vec2 n=vec2(-dir.y,dir.x);
        float w=thick*(1.-.62*s.x)*(kind>1.5&&kind<2.5?1.:.8+.4*r.y);vec2 p=a.xy+n*s.y*w-dir*(s.x-.35)*thick*2.2;
        grain=vec2(s.y,s.x*2.-1.);if(kind>1.5&&kind<2.5)p=a.xy+grain*thick;                // the cover: round grains, not ribbons
        side=s.y;die=r.x;along=s.x;art=d.xy;cut=0.;
        float tw=.62+.38*sin(t*(22.+20.*r.y)+r.x*40.);float late=smoothstep(.55,1.,age);hot=1.-age;
        fade=(1.-smoothstep(.62,1.,age))*mix(1.,tw,late)*(1.-s.x*.92)*step(0.,q)*step(q,own);if(kind>1.5&&kind<2.5)fade=(1.-smoothstep(.70,1.,age))*mix(1.,tw,late*.8)*smoothstep(0.,.14,t);
        if(flip>.5){float h=horizon-p.y;p.y=horizon+h*.46;p.x+=sin(p.y*.16+t*3.)*h*.012;fade*=.46*smoothstep(-2.,14.,h);w*=1.6;}
        cut=p.y;gl_Position=vec4(p/view*2.-1.,0.,1.)*vec4(1.,-1.,1.,1.);}`,
      `precision highp float;varying float side,hot,fade,cut,die,along;varying vec2 art,grain;uniform float soft;uniform vec3 one,two;uniform float kind,hasArt,power,flip,city;uniform sampler2D cover,roof;uniform vec4 land;uniform vec2 view;uniform float dpr;
      void main(){float g=exp(-side*side*5.5);vec3 c=mix(two,one,smoothstep(.35,.80,hot));
        if(kind>1.5&&kind<2.5){if(hasArt>.5){vec3 k=texture2D(cover,art*vec2(.5,.5)+.5).rgb;float m=max(k.r,max(k.g,k.b));c=pow(k,vec3(1.35))*1.25+.012;c+=c*smoothstep(.86,1.,hot)*1.5;}g=1.-smoothstep(.45,1.,length(grain));}
        else c=mix(c,vec3(1.,.96,.86),smoothstep(.80,1.,hot)*.85);
        float a=g*fade*power;if(soft>.5)a*=smoothstep(0.,.3,along)*(1.-along)*1.9;
        if(city>.5&&flip<.5){vec2 q=vec2(gl_FragCoord.x/dpr,view.y-gl_FragCoord.y/dpr);vec2 u=(q-land.xy)/land.zw;if(u.y>0.&&u.x>0.&&u.x<1.)a*=1.-texture2D(roof,u).a;}
        if(a<.004)discard;c*=a;gl_FragColor=vec4(c,min(1.,max(c.r,max(c.g,c.b))));}`);
    /* soft light: the flash, the lit smoke, and the skyline answering it */
    Q = prog(`attribute vec2 p;varying vec2 v;uniform vec4 at;uniform vec2 view;void main(){v=p;vec2 q=at.xy+p*at.zw;gl_Position=vec4(q/view*2.-1.,0.,1.)*vec4(1.,-1.,1.,1.);}`,
      `precision highp float;varying vec2 v;uniform float kind,o,seed;uniform vec3 col;uniform sampler2D rim;
      float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      void main(){vec3 c;if(kind<.5){float r=length(v-.5)*2.;c=col*pow(max(0.,1.-r),2.6)*o;}
        else if(kind<1.5){vec2 q=v*3.+seed;float r=length(v-.5)*2.;float f=n(q)*.55+n(q*2.3+4.)*.3+n(q*5.1)*.15;c=col*smoothstep(.34,.85,f)*pow(max(0.,1.-r),1.5)*o;}
        else{vec4 k=texture2D(rim,v);c=k.rgb*k.a*col*o;}gl_FragColor=vec4(c,min(1.,max(c.r,max(c.g,c.b))));}`);
  } catch (e) { if (/^(localhost|127)/.test(location.hostname)) console.warn('nySky: ' + e.message); return null; }

  /* ---- the sparks: thrown once, kept on the chip ---- */
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(90125);
  const make = (n, put, seg = SEG) => { const v = []; for (let i = 0; i < n; i++) { const d = put(i, n), r = [rnd(), rnd(), rnd()]; for (let k = 0; k < seg; k++) for (const [a, b] of [[0, -1], [1, -1], [0, 1], [1, -1], [0, 1], [1, 1]]) v.push(...d, ...r, (k + a) / seg, b); }
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return { b, n: v.length / 8 }; };
  const GA = Math.PI * (3 - Math.sqrt(5)), few = phone ? .7 : 1;
  const ball = (n, lo, hi) => make(Math.round(n * few), (i, m) => { const y = 1 - 2 * (i + .5) / m, q = Math.sqrt(1 - y * y), a = i * GA, k = lo + (hi - lo) * rnd(); return [Math.cos(a) * q * k, y * k, Math.sin(a) * q * k]; });
  const G = { ball: ball(150, .88, 1), thread: ball(120, .55, 1), dust: ball(70, .2, 1),
    // four grooves and the rim of a record
    rings: (() => { const at = []; for (const [k, n] of [[.57, 54], [.69, 66], [.81, 78], [.93, 88], [1, 120]]) { const m = Math.round(n * (phone ? .8 : 1)); for (let j = 0; j < m; j++) { const a = TAU * (j + .35 * rnd()) / m; at.push([Math.cos(a) * k, Math.sin(a) * k, 0]); } } return make(at.length, i => at[i]); })(),
    // the label: grains laid like a sunflower so a picture reads
    cover: make(phone ? 1100 : 1700, (i, m) => { const k = Math.sqrt((i + .5) / m), a = i * GA; return [Math.cos(a) * k, Math.sin(a) * k, 0]; }, 1),
    wheel: make(phone ? 300 : 460, (i, m) => [i / m, 0, 0], 5), rocket: make(3, () => [0, 0, 0], 14) };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const tex = img => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const load = s => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = s; });
  const arts = new Map(), art = src => { if (!arts.has(src)) arts.set(src, load(src).then(i => dead ? null : tex(i), () => null)); return arts.get(src); };

  let W = 0, H = 0, dpr = 1, dead = false, on = false, raf = 0, clock = 0, prev = 0, shells = [], land = [0, 0, 1, 1], roof = null, rim = null, horizon = 0;
  if (o.city) load(o.city).then(i => { if (!dead) roof = tex(i); }, () => {}), load(o.rim).then(i => { if (!dead) rim = tex(i); }, () => {});
  function fit() { W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (o.city && o.cityBox) { const c = canvas.getBoundingClientRect(), b = o.cityBox.getBoundingClientRect(); land = [b.left - c.left, b.top - c.top, b.width, b.height]; horizon = land[1] + land[3] * o.shore; } }
  const GOLD = [1, .70, .30], EMBER = [1, .38, .10], IVORY = [1, .92, .78], RED = [1, .16, .13];
  const bind = (p, g) => { gl.bindBuffer(gl.ARRAY_BUFFER, g.b); const at = [['d', 3, 0], ['r', 3, 12], ['s', 2, 24]]; for (const [k, n, off] of at) { const l = p.a(k); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, off); } };
  const soft = (kind, at, col, a, seed = 0) => { if (a <= .003) return; gl.useProgram(Q.p); for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const l = Q.a('p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(Q.u.view, W, H); gl.uniform4f(Q.u.at, ...at); gl.uniform1f(Q.u.kind, kind); gl.uniform1f(Q.u.o, a); gl.uniform1f(Q.u.seed, seed); gl.uniform3f(Q.u.col, ...col); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  function sparks(g, s, k) {
    const p = S, u = S.u; gl.useProgram(p.p); bind(p, g);
    gl.uniform2f(u.view, W, H); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.t, k.t); gl.uniform2f(u.at, s.x, s.y); gl.uniform1f(u.size, k.size); gl.uniform1f(u.drag, k.drag || 3); gl.uniform1f(u.fall, k.fall || 0); gl.uniform1f(u.life, k.life); gl.uniform1f(u.tail, k.tail || .1); gl.uniform1f(u.thick, k.thick || 1.3); gl.uniform1f(u.kind, k.kind);
    gl.uniform3f(u.one, ...(k.one || GOLD)); gl.uniform3f(u.two, ...(k.two || EMBER)); gl.uniform1f(u.power, k.power || 1); gl.uniform1f(u.horizon, horizon); gl.uniform4f(u.land, ...land); gl.uniform1f(u.city, roof ? 1 : 0); gl.uniform1f(u.hasArt, k.art ? 1 : 0); gl.uniform1i(u.cover, 0); gl.uniform1i(u.roof, 1); if (u.from) gl.uniform2f(u.from, ...(k.from || [s.x, s.y]));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, k.art || blank); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, roof || blank);
    gl.uniform1f(u.flip, 0); gl.drawArrays(gl.TRIANGLES, 0, g.n); if (k.kind !== 2) { gl.uniform1f(u.thick, (k.thick || 1.3) * 5.5); gl.uniform1f(u.power, (k.power || 1) * .15); gl.uniform1f(u.soft, 1); gl.drawArrays(gl.TRIANGLES, 0, g.n); gl.uniform1f(u.soft, 0); gl.uniform1f(u.thick, k.thick || 1.3); gl.uniform1f(u.power, k.power || 1); } if (o.city && horizon && k.kind < 3) { gl.uniform1f(u.flip, 1); gl.drawArrays(gl.TRIANGLES, 0, g.n); }
  }
  const blank = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); return t; })();
  function paint() {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const lit = [0, 0, 0];
    for (const s of shells) {
      const t = clock - s.born; if (t < 0) continue; if (s.el) { const r = s.el.getBoundingClientRect(); s.x = r.left + r.width / 2; s.y = r.top + r.height / 2; }
      if (t < s.rise) { sparks(G.rocket, s, { kind: 4, t, life: s.rise, tail: .34, thick: 1.5, size: 1, one: GOLD, from: [s.x0, s.y0], power: .9 }); continue; }
      const q = t - s.rise, c = s.glow, flash = Math.exp(-q * 5.5) * 1.25 + Math.exp(-q * 1.15) * .42; if (s.type !== 'wheel') { const R = s.size * (s.type === 'pop' ? 1.6 : 3.1); soft(0, [s.x - R, s.y - R, R * 2, R * 2], c, flash * (s.type === 'pop' ? .22 : .46)); }
      if (o.city) { const k = flash * (s.type === 'willow' ? 1.15 : 1); for (let i = 0; i < 3; i++) lit[i] += c[i] * k; const R = s.size * (1.25 + q * .12); soft(1, [s.x - R + q * 7, s.y - R + q * 5, R * 2, R * 2], c.map(v => v * .55 + .08), .30 * Math.min(1, q * 2) * Math.exp(-q * .62), s.seed); }
      if (s.type === 'record') {
        sparks(G.rings, s, { kind: 1, t: q, size: s.size, drag: 3.4, fall: 10 * s.k, life: 3.5, tail: .16, thick: 1.35 * s.w, one: IVORY, two: GOLD, power: 1.1 });
        sparks(G.cover, s, { kind: 2, t: q, size: s.size * .47, drag: 3.6, fall: 7 * s.k, life: 3.5, thick: s.size * .47 * (phone ? .036 : .029), one: s.one, two: s.two, art: s.art, power: 1.15 });
        sparks(G.dust, s, { kind: 0, t: q, size: s.size * 1.16, drag: 2.8, fall: 30 * s.k, life: 1.5, tail: .10, thick: .8 * s.w, one: GOLD, two: RED });
      } else if (s.type === 'willow') { sparks(G.thread, s, { kind: 0, t: q, size: s.size * 1.12, drag: 1.75, fall: 52 * s.k, life: 4.3, tail: 1.05, thick: 1.2 * s.w, one: [1, .78, .42], two: [1, .42, .12], power: .95 });
      } else if (s.type === 'peony') { sparks(G.ball, s, { kind: 0, t: q, size: s.size, drag: 2.7, fall: 34 * s.k, life: 2.5, tail: .24, thick: 1.6 * s.w, one: s.one, two: s.two }); sparks(G.dust, s, { kind: 0, t: q, size: s.size * .52, drag: 3, fall: 26 * s.k, life: 1.8, tail: .12, thick: 1.2 * s.w, one: IVORY, two: GOLD });
      } else if (s.type === 'pop') { sparks(G.dust, s, { kind: 0, t: q, size: s.size, drag: 4.2, fall: 120 * s.k, life: 1.05, tail: .10, thick: 1.15, one: s.one, two: s.two }); sparks(G.dust, s, { kind: 0, t: q, size: s.size * .6, drag: 5, fall: 90 * s.k, life: .8, tail: .06, thick: 1, one: IVORY, two: GOLD });
      } else if (s.type === 'wheel') sparks(G.wheel, s, { kind: 3, t: q, size: s.size, fall: 210 * s.k, life: s.life, tail: .055, thick: 1.0, one: IVORY, two: [1, .55, .18], power: .95 });
    }
    if (rim && (lit[0] || lit[1])) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rim); soft(2, land, lit.map(v => Math.min(1.8, v)), 2.1); }
  }
  const LIFE = { record: 3.7, willow: 4.4, peony: 2.6, pop: 1.1 };
  function loop(now) { if (!on || dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; clock += dt; shells = shells.filter(s => clock - s.born < s.rise + (s.life || LIFE[s.type])); if (o.tick) o.tick(clock, shells.length); paint(); if (!shells.length && o.once) { stop(); if (o.done) o.done(); } }
  function start() { if (on || dead) return; on = true; prev = performance.now(); if (!W) fit(); raf = requestAnimationFrame(loop); }
  function stop() { on = false; cancelAnimationFrame(raf); }
  /* x, y in the canvas's own pixels; `rise` 0 bursts at once */
  function launch(type, x, y, k = {}) {
    if (dead) return; if (!W) fit(); if (shells.length > (phone ? 5 : 8)) shells.shift();
    const size = k.size || Math.min(W, H) * .3, s = { type, x, y, size, k: size / 110, w: Math.max(1, size / 120), born: clock + (k.wait || 0), rise: k.rise === undefined ? .95 : k.rise, x0: x + (rnd() - .5) * W * .08, y0: k.y0 || horizon || H + 20, seed: rnd() * 50, one: k.one || GOLD, two: k.two || RED, el: k.el, glow: k.glow || (type === 'willow' ? [1, .62, .26] : k.two || GOLD), life: k.life, art: null };
    shells.push(s); if (k.art) art(k.art).then(t => { s.art = t; }); start(); return s;
  }
  // a single picture, for people who asked for less motion
  function still(list) { fit(); const go = () => { if (dead) return; clock = 10; shells = []; for (const [type, x, y, q] of list) { launch(type, x, y, { rise: 0 }); shells[shells.length - 1].born = clock - q; } stop(); paint(); }; setTimeout(go, 60); setTimeout(go, 900); }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; stop(); canvas.style.visibility = 'hidden'; });
  return { launch, fit, start, stop, still, get busy() { return shells.length; }, get size() { return [W, H, horizon]; }, art, end() { if (dead) return; stop(); dead = true; const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } };
}
