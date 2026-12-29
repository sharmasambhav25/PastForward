/* ============================== THE MIRROR HERO ==============================
   The year and the mirror ball of the New Year home, lit live. The numerals were modelled in Blender as
   mirror mosaic with a brass edge; what ships is their surface (brand/newyear/year-*.webp: which way every
   point faces, how deep it sits) and the room they reflect (room.webp). The graphics chip then does what a
   mirror does, every frame, so the light slides across the tiles as the ball turns and as the pointer moves.
   One canvas under the words. No graphics chip, or reduced motion: one still frame, or the plain picture. */
function nyGlass({ canvas, hero, box, disc, year }) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const phone = innerWidth < 700, TAU = Math.PI * 2, PITCH = 1 / 19;
  const HEAD = 'precision highp float;varying vec2 v;';
  const ROOM = `uniform sampler2D room;uniform float turn;
    vec3 lit(vec3 r,float blur){r=normalize(r);float a=atan(r.x,r.z)+turn;vec2 u=vec2(.5-a/6.28318530718,acos(clamp(r.y,-1.,1.))/3.14159265359);vec3 c=pow(texture2D(room,u,blur).rgb,vec3(2.6))*14.;return mix(vec3(dot(c,vec3(.3,.5,.2))),c,.62);}
    vec3 film(vec3 c){c=c*1.12/(1.+c*.80);c=clamp(c,0.,1.);c=pow(c,vec3(.4545));return mix(c,c*c*(3.-2.*c),.55);}
    float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}`;
  const QUAD = 'attribute vec2 p;varying vec2 v;uniform vec4 at;uniform vec2 view;void main(){v=p;vec2 q=at.xy+p*at.zw;gl_Position=vec4(q/view*2.-1.,0.,1.)*vec4(1.,-1.,1.,1.);}';
  const build = (vs, fs) => {
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error('link');
    const u = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(pr, i).name; u[k] = gl.getUniformLocation(pr, k); }
    return { pr, u, a: n => gl.getAttribLocation(pr, n) };
  };
  let P;
  try {
    P = {
      /* a numeral: every mirror shows its own patch of the room */
      num: build(QUAD, `${HEAD}uniform sampler2D map;uniform vec4 cell;uniform vec2 lean;uniform float slide,t,flash,seed;uniform vec3 lamp;${ROOM}
        void main(){float y=v.y-slide;if(y<0.||y>1.)discard;vec4 m=texture2D(map,cell.xy+vec2(v.x,y)*cell.zw);if(m.a<.01)discard;
          vec3 n=vec3(m.rg*2.-1.,0.);n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));float brass=step(.5,m.b);float ao=mix(m.b/.46,(m.b-.52)/.48,brass);ao=clamp(ao,0.,1.);
          vec2 q=vec2((v.x-.5)*.56,.5-y);vec3 eye=normalize(vec3(q.x*.55+cell.x*.5-.35,q.y*.7,-1.));
          vec3 r=reflect(eye,n);r.xy+=lean;
          vec2 g=vec2(q.x/${PITCH.toFixed(6)}+.5,q.y/${PITCH.toFixed(6)}),id=floor(g),in_=fract(g)-.5;float h=hash(id+seed),h2=hash(id+seed+9.);
          vec3 silver=vec3(1.,.97,.93),gold=vec3(1.,.72,.36),ruby=vec3(.80,.10,.11);vec3 tint=h>.965?ruby:h>.82?gold:silver;
          r.xy+=(vec2(h,h2)-.5)*.78*(1.-brass);vec3 look=r;look.xy+=in_*(.45+.4*h2);                       // a hand-laid mirror is never quite flat: it shows a slice of the room, not one colour
          float s=max(0.,dot(normalize(r),lamp)),sl=max(0.,dot(normalize(look),lamp));
          vec3 mir=lit(look,0.);mir=pow(mir,vec3(1.22))*3.5+vec3(.022,.020,.020);mir*=tint*mix(.16,1.,ao*ao);
          mir+=tint*(pow(sl,240.)*18.+pow(s,30.)*(.55+.9*h2))*ao;
          vec3 br=(pow(lit(r,1.6),vec3(1.12))*2.5+.05)*vec3(1.,.63,.25)*(.25+.75*ao)+vec3(1.,.80,.46)*pow(s,44.)*3.4;
          vec3 c=mix(mir*1.38,br*1.12,brass)*(1.+flash*1.6);
          gl_FragColor=vec4(film(c)*m.a,m.a);}`),
      /* the ball: a sphere of flat mirrors, worked out exactly at every pixel, so it turns without steps */
      ball: build(QUAD, `${HEAD}uniform float spin,rows,flash,px;uniform vec2 lean;uniform vec3 lamp;${ROOM}
        void main(){vec2 q=(v-.5)*2.2;q.y=-q.y;float d=length(q);float a=smoothstep(1.+px,1.-px,d);
          vec2 cp=vec2(q.x,q.y-1.045);float cap=step(abs(cp.x),.15)*step(abs(cp.y),.055);
          if(a<=0.&&cap<=0.)discard;
          vec3 c=vec3(0.);
          if(a>0.){vec2 k=q*min(1.,.992/max(d,.001));vec3 s=vec3(k,sqrt(max(.0157,1.-dot(k,k))));float la=asin(clamp(s.y,-1.,1.)),lo=atan(s.x,s.z)+spin;
            float R=floor((la/3.14159265+.5)*rows);float lm=((R+.5)/rows-.5)*3.14159265;float n=max(6.,floor(rows*2.*cos(lm)+.5));
            float f=lo/6.2831853*n;float C=floor(f);float lc=(C+.5)/n*6.2831853-spin;vec2 id=vec2(mod(C,n),R);
            float h=hash(id+.5),h2=hash(id+7.3),h3=hash(id+3.1);
            vec3 nn=vec3(cos(lm)*sin(lc),sin(lm),cos(lm)*cos(lc));nn=normalize(nn+(vec3(h,h2,h3)-.5)*.11);
            vec2 cel=vec2(fract(f)-.5,fract((la/3.14159265+.5)*rows)-.5);vec2 w=vec2(max(.02,px*n*.16/max(.12,cos(la))/max(.07,s.z)),max(.02,px*rows*.32/max(.07,s.z)));
            vec2 e=smoothstep(vec2(.5),vec2(.5)-w-.035,abs(cel));float tile=mix(e.x*e.y,.55,smoothstep(.16,.42,max(w.x,w.y)));
            vec3 bev=normalize(nn+vec3(cel.x*.10*cos(lc),cel.y*.10,0.));
            vec3 r=reflect(normalize(vec3(q*.16,-1.)),bev);r.xy+=lean;
            vec3 tint=h2>.97?vec3(.80,.14,.13):h2>.85?vec3(1.,.74,.40):vec3(1.,.97,.93);float g=max(0.,dot(normalize(r),lamp));
            c=(lit(r,0.)*2.5+.035)*tint+tint*(pow(g,300.)*22.+pow(g,24.)*.35);
            c=mix(vec3(.012,.009,.009),c,tile)*(.18+.82*smoothstep(.02,.62,s.z));}
          vec3 m=vec3(.62,.55,.47)*(1.-pow(abs(cp.x)/.15,2.)*.75);c=a>0.?c:m;a=max(a,cap);
          gl_FragColor=vec4(film(c*(1.+flash))*a,a);}`),
      /* what the ball throws on the wall: each patch lights the posters it lands on */
      spot: build(`attribute vec4 f;attribute vec3 k;varying vec2 v;varying vec3 uvk;uniform vec2 view,ball;uniform float rot,size,far;uniform vec4 cover;varying float lum;
        void main(){float l=mod(f.x+rot+3.14159265,6.2831853)-3.14159265;float z=cos(l);float on=step(.17,z);float o=1./max(z,.17);
          vec2 c=ball+vec2(far*tan(clamp(l,-1.4,1.4)),far*tan(f.y)*o);vec2 s=size*f.z*vec2(min(2.6,o),min(1.5,.75+.25*o));float a=l*.45+f.w;
          vec2 p=k.xy*s;p=vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a))+c;v=k.xy;lum=on*k.z*smoothstep(.17,.42,z)/sqrt(o);uvk=vec3((p-cover.xy)/cover.zw,f.w);
          gl_Position=vec4(p/view*2.-1.,0.,1.)*vec4(1.,-1.,1.,1.);}`,
        `precision highp float;varying vec2 v;varying vec3 uvk;varying float lum;uniform sampler2D wall;uniform float power,hasWall;
        void main(){vec2 e=smoothstep(vec2(1.),vec2(.22),abs(v));float a=e.x*e.y*lum*power;if(a<.003)discard;vec3 w=mix(vec3(.35),texture2D(wall,uvk.xy).rgb,hasWall);
          vec3 t=fract(uvk.z*7.)>.86?vec3(1.,.45,.38):fract(uvk.z*7.)>.66?vec3(1.,.82,.55):vec3(1.,.95,.86);vec3 c=(w*1.25+.055)*t*a;gl_FragColor=vec4(c,min(1.,max(c.r,max(c.g,c.b))));}`   /* opacity too: Safari drops colour that has none */),
      /* star glints off the brightest mirrors, the halo round the ball and the wire it hangs from */
      star: build(QUAD, `${HEAD}uniform float o,kind;uniform vec3 col;void main(){vec2 q=abs(v-.5)*2.;float a;
        if(kind<.5){float r=length(q);a=exp(-r*r*30.)*1.1+(1.-smoothstep(0.,1.,max(q.x,q.y)))*(.010/(q.x+.012)*step(q.x,.3)+.010/(q.y+.012)*step(q.y,.3))*(1.-smoothstep(.2,1.,r));}
        else if(kind<1.5){float r=length(q);a=pow(max(0.,1.-r),2.4);}else a=1.;
        vec3 c=col*a*o;gl_FragColor=vec4(c,kind>1.5?o*a:min(1.,max(c.r,max(c.g,c.b))));}`)
    };
  } catch (e) { return null; }

  const buf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
  const quad = buf([0, 0, 1, 0, 0, 1, 1, 1]);
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(year);
  const COUNT = phone ? 110 : 210, sp = [];
  for (let i = 0; i < COUNT; i++) { const f = [rnd() * TAU, (rnd() - .40) * 2.1, .55 + rnd() * .75, (rnd() - .5) * .8], o = .3 + rnd() * .7; for (const c of [[-1, -1], [1, -1], [-1, 1], [1, -1], [-1, 1], [1, 1]]) sp.push(...f, ...c, o); }
  const spots = buf(sp);
  const tex = (unit, img, mip) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([60, 56, 54, 255]));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (mip) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); }
    return t;
  };
  tex(0); tex(1); tex(2);
  let ready = 0, hasWall = 0, dead = false, soft = 1, W = 0, H = 0, dpr = 1, ball = null, nums = [], cover = [0, 0, 1, 1], tiles = [], wallImg = null;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.fetchPriority = 'low'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const loaded = Promise.all([load(photo(phone ? 'newyear/year-p' : 'newyear/year-l')), load(photo('newyear/room'))]).then(([m, r]) => {
    if (dead) return; tex(0, m); tex(1, r, true); ready = 1; findTiles(m);
  });
  /* the middle of every mirror and the way it faces, read off the same picture, so stars sit on real tiles */
  function findTiles(m) {
    const c = document.createElement('canvas'), w = c.width = m.naturalWidth, h = c.height = m.naturalHeight, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0);
    const d = x.getImageData(0, 0, w, h).data, cw = w / 4; tiles = [[], [], [], []];
    for (let k = 0; k < 4; k++) for (let j = -9.5; j <= 9.5; j++) for (let i = -5; i <= 5; i++) {
      const u = .5 + i * PITCH / .56, y = .5 - j * PITCH, X = Math.round(k * cw + u * cw), Y = Math.round(y * h); if (u < .04 || u > .96 || y < .03 || y > .97) continue;
      const q = (Y * w + X) * 4; if (d[q + 3] < 250 || d[q + 2] > 127) continue;
      const nx = d[q] / 127.5 - 1, ny = d[q + 1] / 127.5 - 1; tiles[k].push({ u, y, i, j: Math.floor((.5 - y) / PITCH + .5), nx, ny, nz: Math.sqrt(Math.max(.02, 1 - nx * nx - ny * ny)) });
    }
  }
  function wallFrom(img) { wallImg = img; if (!img || !img.complete || !img.naturalWidth) return; try { tex(2, img); hasWall = 1; } catch (e) { hasWall = 0; } }
  function fit() {
    const hr = hero.getBoundingClientRect(), b = box.getBoundingClientRect(), o = disc.getBoundingClientRect();
    W = hero.clientWidth; H = hero.clientHeight; dpr = Math.min(phone ? 2.5 : 2, devicePixelRatio || 1) * soft;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    // numerals: 0.96 of the cell is glyph, and the cell is .56 as wide as it is tall
    const nh = b.height / .96, nw = nh * .56, y = b.top - hr.top - (nh - b.height) / 2, gap = b.height * .05, gw = b.height * .5 / .96, side = (nw - gw) / 2, L = o.left - hr.left, R = o.right - hr.left;
    nums = [{ c: 0, x: L - gap - gw - side }, { c: 1, x: R + gap - side }, { c: 2, from: 3, x: R + gap * 2 + gw - side }].map(n => ({ ...n, y, w: nw, h: nh }));
    const hdr = document.getElementById('hdr'), top = hdr ? Math.max(0, hdr.getBoundingClientRect().bottom - hr.top) : 0, small = W < 700;
    const r = small ? 29 : Math.min(96, W * .064);
    ball = { x: W * (small ? .885 : .86), y: Math.max(0, Math.min(top, 100)) + (small ? 17 : H * .12) + r, r };
    if (wallImg && wallImg.naturalWidth) {   // the photo as the page crops it: cover, held at 50% 38%
      const k = Math.max(W / wallImg.naturalWidth, H / wallImg.naturalHeight), w = wallImg.naturalWidth * k, h = wallImg.naturalHeight * k; cover = [(W - w) * .5, (H - h) * .38, w, h];
    }
  }
  const use = (p, at) => { gl.useProgram(p.pr); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const a = p.a('p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(p.u.view, W, H); if (at) gl.uniform4f(p.u.at, ...at); };
  const draw = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const fr = a => a - Math.floor(a), hash = (x, y) => { x = fr(x * 123.34); y = fr(y * 345.45); const d = x * (x + 34.345) + y * (y + 34.345); return fr((x + d) * (y + d)); };
  const norm = v => { const l = Math.hypot(...v); return v.map(a => a / l); };

  /* s: seconds, spin of the ball, lean of the light (pointer), roll 0..1 of the last numeral, drop of the ball (px), sway (radians), flash 0..1 */
  function paint(s) {
    if (dead || !W) return;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND);
    const len = ball.y + s.drop, bx = ball.x + Math.sin(s.sway) * Math.max(40, len), by = Math.cos(s.sway) * len, r = ball.r;
    const lamp = norm([Math.sin(s.t * .43) * .30 + s.lean[0] * .9 - .05, .10 + Math.cos(s.t * .31) * .20 + s.lean[1] * .9, 1]);
    // light on the wall
    { const p = P.spot; gl.useProgram(p.pr); gl.bindBuffer(gl.ARRAY_BUFFER, spots); gl.blendFunc(gl.ONE, gl.ONE); const f = p.a('f'), k = p.a('k');
      gl.enableVertexAttribArray(f); gl.vertexAttribPointer(f, 4, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 28, 16);
      gl.uniform2f(p.u.view, W, H); gl.uniform2f(p.u.ball, bx, by); gl.uniform1f(p.u.rot, s.spin); gl.uniform1f(p.u.size, W < 700 ? 8.5 : 15); gl.uniform1f(p.u.far, Math.max(W, H) * .3); gl.uniform4f(p.u.cover, ...cover);
      gl.uniform1i(p.u.wall, 2); gl.uniform1f(p.u.hasWall, hasWall); gl.uniform1f(p.u.power, s.on * (W < 700 ? 1.35 : 1.1) * (1 + s.flash * 1.3)); gl.drawArrays(gl.TRIANGLES, 0, COUNT * 6); gl.disableVertexAttribArray(k); gl.disableVertexAttribArray(f); }
    // halo and wire
    use(P.star, [bx - r * 3, by - r * 3, r * 6, r * 6]); gl.uniform1f(P.star.u.kind, 1); gl.uniform1f(P.star.u.o, .20 * s.on * (1 + s.flash * 3)); gl.uniform3f(P.star.u.col, 1, .90, .74); draw();
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    { const n = Math.max(1, Math.ceil(Math.abs(bx - ball.x) / 2)), topY = 0, h = by - r * 1.08; for (let i = 0; i < n; i++) { use(P.star, [ball.x + (bx - ball.x) * (i + .5) / n - .5, topY + h * i / n, 1.1, h / n + .5]); gl.uniform1f(P.star.u.kind, 2); gl.uniform1f(P.star.u.o, .55); gl.uniform3f(P.star.u.col, .80, .74, .66); draw(); } }
    if (!ready) return;
    use(P.ball, [bx - r * 1.1, by - r * 1.1, r * 2.2, r * 2.2]); { const u = P.ball.u; gl.uniform1i(u.room, 1); gl.uniform1f(u.turn, .25); gl.uniform1f(u.spin, s.spin * -1); gl.uniform1f(u.rows, W < 700 ? 14 : 20); gl.uniform1f(u.flash, s.flash); gl.uniform1f(u.px, 1.1 / (r * dpr)); gl.uniform2f(u.lean, s.lean[0] * .5, s.lean[1] * .5); gl.uniform3f(u.lamp, ...lamp); } draw();
    // the year
    const cell = (n, c, slide) => { use(P.num, [n.x, n.y, n.w, n.h]); const u = P.num.u; gl.uniform1i(u.map, 0); gl.uniform1i(u.room, 1); gl.uniform4f(u.cell, c / 4, 0, .25, 1); gl.uniform1f(u.turn, Math.sin(s.t * .17) * .55); gl.uniform1f(u.slide, slide); gl.uniform1f(u.flash, s.flash); gl.uniform1f(u.seed, c * 3.7 + 1); gl.uniform2f(u.lean, ...s.lean); gl.uniform3f(u.lamp, ...lamp); draw(); };
    for (const n of nums) { if (n.from !== undefined && s.roll < 1) { cell(n, n.from, -s.roll * 1.06); cell(n, n.c, (1 - s.roll) * 1.06); } else cell(n, n.c, 0); }
    // stars, only where a mirror throws the lamp straight at you
    gl.blendFunc(gl.ONE, gl.ONE); let shown = 0; const max = W < 700 ? 5 : 9;
    for (const n of nums) { if (s.roll < 1 && n.from !== undefined) continue; for (const q of tiles[n.c] || []) {
      const ex = (q.u - .5) * .56 * .55 + n.c / 4 * .5 - .35, ey = (.5 - q.y) * .7, el = Math.hypot(ex, ey, 1), e = [ex / el, ey / el, -1 / el], dn = 2 * (e[0] * q.nx + e[1] * q.ny + e[2] * q.nz);
      const sd = n.c * 3.7 + 1, r0 = norm([e[0] - dn * q.nx, e[1] - dn * q.ny, e[2] - dn * q.nz]), rr = norm([r0[0] + s.lean[0] + (hash(q.i + sd, q.j + sd) - .5) * .78, r0[1] + s.lean[1] + (hash(q.i + sd + 9, q.j + sd + 9) - .5) * .78, r0[2]]), g = Math.pow(Math.max(0, rr[0] * lamp[0] + rr[1] * lamp[1] + rr[2] * lamp[2]), 420);
      if (g < .25 || shown >= max) continue; shown++;
      const z = n.h * (.13 + .17 * g); use(P.star, [n.x + q.u * n.w - z, n.y + q.y * n.h - z, z * 2, z * 2]); gl.uniform1f(P.star.u.kind, 0); gl.uniform1f(P.star.u.o, (g - .25) * 1.1); gl.uniform3f(P.star.u.col, 1, .95, .84); draw(); } }
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; canvas.style.visibility = 'hidden'; hero.classList.add('ny-plain'); });
  return { fit, paint, wallFrom, loaded, softer() { soft = Math.max(.5, soft * .75); }, near: (x, y) => ball && Math.hypot(x - ball.x, y - ball.y) < Math.max(44, ball.r * 1.4), get ball() { return ball; }, end() { if (dead) return; dead = true; const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } };
}
