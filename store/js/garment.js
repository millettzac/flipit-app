/* Garment renderer.
   Draws turtlenecks, sweaters, hoodies and tees as lit knitwear with WebGL2, from a plain "spec":
   { type, knit, body, trim, thread, emblem, text, art, place, size }
   Flat silhouettes are turned into soft volume once per garment type, then a shader adds stitches and light. */
const Garment = (() => {
  const W = 1000, H = 1150, /* drawn at 1:1.15, shown at 1:1.04 */ LW = 500, LH = 575;
  const KNITS = { jersey: 0, cable: 1, rib: 2, monogram: 3, argyle: 4, fleece: 5, stripe: 6, quilt: 7, rays: 8, wave: 9, sparkle: 10 };
  const MAT = { knit: 0, rib: 1, lining: 2, metal: 3, plain: 4, cord: 5 };
  let brandInitial = 'D', brandName = 'Maison Dorvane';

  /* ---------- silhouettes: each path is the left half, mirrored ---------- */
  const SLEEVE = 'M264 256C204 274 168 335 152 425C130 560 108 730 97 885L194 902C214 770 256 610 298 480L306 380Z';
  const CUFF = 'M97 868C92 910 90 955 95 992C124 1004 160 1005 187 997C192 962 195 930 197 888C160 888 130 880 97 868Z';
  const HEM = 'M503 962C430 962 340 957 281 946C284 985 290 1022 297 1054C350 1066 430 1071 503 1071Z';
  const BODY_TAIL = 'C358 215 304 236 250 262C264 320 284 385 290 455C296 600 286 800 281 965C350 990 430 1000 503 1000Z';
  const s = (d, mat, o) => ({ d, mat, ...o });
  const arms = [s(SLEEVE, 'knit', { arm: 1 }), s(CUFF, 'rib', { arm: 1 })];
  const crewNeck = [
    s('M503 176C460 176 430 178 404 183L391 203C404 246 455 285 503 285Z', 'lining'),
    s('M503 158C458 158 424 166 400 184C430 196 462 200 503 200Z', 'rib', { dim: .6 })
  ];
  const SHAPES = {
    turtleneck: [
      ...arms, s('M503 215L410 190' + BODY_TAIL, 'knit'), s(HEM, 'rib'),
      s('M503 92C455 92 420 98 412 110C424 134 460 142 503 142Z', 'lining'),
      s('M503 134C460 134 424 126 411 107C400 140 394 182 384 226C418 258 460 268 503 268Z', 'rib', { lift: 1 })
    ],
    sweater: [
      ...crewNeck, ...arms, s('M503 282C452 282 412 244 400 190' + BODY_TAIL, 'knit'), s(HEM, 'rib'),
      s('M503 306C432 306 388 258 374 203L403 184C417 240 458 270 503 270Z', 'rib')
    ],
    hoodie: [
      ...arms, s('M503 215L410 190' + BODY_TAIL, 'knit'),
      s('M503 722L398 722C384 782 352 832 332 852L330 950L503 956Z', 'plain'), s(HEM, 'rib'),
      s('M503 26C402 26 344 88 336 170C332 215 326 244 308 262C366 306 440 334 503 340Z', 'plain', { lift: 1 }),
      s('M503 74C428 77 388 124 386 184C385 244 428 296 503 330Z', 'plain'),
      s('M503 96C446 99 412 138 410 186C409 232 444 274 503 304Z', 'lining'),
      s('M446 300C438 360 446 410 438 486', 'cord', { stroke: 10 }), s('M438 480L436 512', 'metal', { stroke: 13 })
    ],
    tee: [
      ...crewNeck,
      s('M264 256C206 284 160 362 126 476C164 508 226 528 276 530L306 380Z', 'knit', { arm: 1 }),
      s('M503 282C452 282 412 244 400 190' + BODY_TAIL.replace('503 1000', '503 1030').replace('281 965C350 990 430 1000', '283 1005C350 1024 430 1030'), 'knit'),
      s('M503 296C438 296 394 254 382 199L403 184C417 240 458 270 503 270Z', 'rib')
    ]
  };
  /* soft creases: x1 y1 cx cy x2 y2 width strength */
  const FOLDS = [
    [285, 440, 335, 430, 395, 370, 20, 7], [290, 475, 345, 490, 410, 465, 18, 5], [300, 880, 380, 905, 470, 890, 26, 5],
    [284, 800, 340, 840, 420, 842, 22, 5], [285, 640, 325, 690, 380, 700, 22, 4], [160, 560, 205, 590, 250, 575, 16, 7],
    [142, 625, 185, 640, 232, 618, 16, 6], [120, 790, 160, 812, 205, 795, 14, 6], [112, 840, 150, 858, 200, 842, 12, 6],
    [205, 330, 230, 400, 250, 470, 20, 5], [330, 270, 345, 350, 320, 420, 22, 4]
  ];

  /* ---------- silhouettes to volume (CPU, once per type) ---------- */
  function blur(src, r, flat) {
    let a = src, b = new Float32Array(src.length);
    const pass = (from, to, n, m, sn, sm) => {
      const k = 1 / (2 * r + 1);
      for (let j = 0; j < m; j++) {
        let o = j * sm, sum = 0;
        for (let i = -r; i <= r; i++) sum += from[o + Math.min(n - 1, Math.max(0, i)) * sn];
        for (let i = 0; i < n; i++) {
          to[o + i * sn] = sum * k;
          sum += from[o + Math.min(n - 1, i + r + 1) * sn] - from[o + Math.max(0, i - r) * sn];
        }
      }
    };
    let out = new Float32Array(a);
    for (let t = 0; t < 2; t++) { pass(out, b, LW, LH, 1, LW); if (flat) out.set(b); else pass(b, out, LH, LW, LW, 1); }
    return out;
  }
  const scratch = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };

  function drawPart(ctx, p, side) {
    ctx.save();
    if (side) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    const path = new Path2D(p.d);
    if (p.stroke) { ctx.lineWidth = p.stroke; ctx.lineCap = 'round'; ctx.stroke(path); } else ctx.fill(path);
    ctx.restore();
  }
  function readAlpha(ctx, w, h) {
    const d = ctx.getImageData(0, 0, w, h).data, out = new Float32Array(w * h);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255;
    return out;
  }

  const shapes = {};
  function shape(type) {
    if (shapes[type]) return shapes[type];
    const big = scratch(W, H), low = scratch(LW, LH);
    low.scale(.5, .5);
    const ids = new Uint8Array(W * H * 4), N = LW * LH;
    const nx = new Float32Array(N), ny = new Float32Array(N), ao = new Float32Array(N).fill(1);
    const info = new Float32Array(64);

    const folds = new Float32Array(N);
    for (const [x1, y1, cx, cy, x2, y2, wd, amp] of FOLDS) {
      low.clearRect(0, 0, W, H); low.lineWidth = wd; low.lineCap = 'round';
      low.beginPath(); low.moveTo(x1, y1); low.quadraticCurveTo(cx, cy, x2, y2); low.stroke();
      low.beginPath(); low.moveTo(W - x1, y1 + 22); low.quadraticCurveTo(W - cx, cy + 34, W - x2, y2 + 12); low.stroke();
      const f = blur(readAlpha(low, LW, LH), Math.round(wd / 3));
      for (let i = 0; i < N; i++) folds[i] += f[i] * amp;
    }
    const jobs = [];
    SHAPES[type].forEach(p => p.arm || p.stroke ? jobs.push([p, [0]], [p, [1]]) : jobs.push([p, [0, 1]]));
    jobs.forEach(([p, sides], k) => {
      const id = k + 1;
      big.clearRect(0, 0, W, H); low.clearRect(0, 0, W, H);
      sides.forEach(sd => { drawPart(big, p, sd); drawPart(low, p, sd); });
      const px = big.getImageData(0, 0, W, H).data;
      for (let i = 0; i < W * H; i++) {
        const a = px[i * 4 + 3];
        if (a > 127) ids[i * 4] = id * 8;
        if (a > ids[i * 4 + 1]) ids[i * 4 + 1] = a;
      }
      const m = readAlpha(low, LW, LH), thin = p.stroke ? 2 : 0;
      const b1 = blur(m, thin || 4), b2 = thin ? b1 : blur(m, 13, !p.lift), b3 = thin ? b1 : blur(m, 34, !p.lift);
      const h = new Float32Array(N), q = v => Math.pow(Math.max(0, 2 * v - 1), .62);
      const soft = p.mat === 'lining' ? 0 : 1;
      for (let i = 0; i < N; i++) h[i] = m[i] > .02 ? soft * (q(b1[i]) * (thin ? 6 : 5) + q(b2[i]) * (thin ? 0 : 15) + b3[i] * (thin ? 0 : 42) + (thin ? 0 : folds[i])) : 0;
      const cast = blur(m, p.lift ? 13 : 8), drop = (p.lift ? 11 : 6) * LW;
      for (let y = 1; y < LH - 1; y++) for (let x = 1; x < LW - 1; x++) {
        const i = y * LW + x;
        if (m[i] > .5) {
          nx[i] = (h[i - 1] - h[i + 1]) * .5; ny[i] = (h[i - LW] - h[i + LW]) * .5;
          ao[i] = (p.mat === 'lining' ? .3 : p.dim || 1) * (.62 + .38 * Math.min(1, Math.max(0, 2 * b1[i] - 1) * 1.5));
        } else ao[i] *= 1 - .6 * cast[Math.max(0, i - drop)];
      }
      const ang = p.arm ? (sides[0] ? 1 : -1) * (type === 'tee' ? .32 : .135) : 0;
      const ox = p.arm ? (sides[0] ? W - 235 : 235) : 500;
      info.set([ang, ox, p.arm ? 300 : 620, MAT[p.mat]], id * 4);
    });
    const vol = new Uint8Array(N * 4), e = v => Math.max(0, Math.min(255, (Math.max(-3, Math.min(3, v)) / 6 + .5) * 255));
    for (let i = 0; i < N; i++) { vol[i * 4] = e(nx[i]); vol[i * 4 + 1] = e(ny[i]); vol[i * 4 + 2] = ao[i] * 255; vol[i * 4 + 3] = 255; }
    return shapes[type] = { ids, vol, info };
  }

  /* ---------- shader ---------- */
  const VERT = `#version 300 es
  in vec2 a; out vec2 v; void main(){ v = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;
  const FRAG = `#version 300 es
  precision highp float; in vec2 v; out vec4 o;
  uniform sampler2D uIds,uVol,uTile,uDecal;
  uniform vec4 uPart[16]; uniform vec4 uView,uPlace; uniform vec3 uBody,uTrim,uThread; uniform vec3 uLight;
  uniform int uKnit,uSatin; uniform float uCloth,uAspect;
  const float PI=3.14159265;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){return noise(p)*.5+noise(p*2.1)*.3+noise(p*4.3)*.2;}
  float stitch(vec2 p,float w){vec2 q=p/vec2(w,w*.82);float a=abs(fract(q.x)*2.-1.);float c=1.-pow(abs(a-.5)*2.,2.);return sqrt(max(c,0.))*(.35+.65*sin(PI*fract(q.y+a*.75)));}
  float strand(float x,float c,float r,float z){float d=(x-c)/r;return d*d<1.?sqrt(1.-d*d)*.75+z*.3:0.;}
  float braid(vec2 p){float t=p.y*2.*PI/150.,h=0.;for(int i=0;i<3;i++){float f=t+float(i)*2.*PI/3.;h=max(h,strand(p.x,sin(f)*27.,17.,sin(2.*f)));}return h;}
  float rope(vec2 p){float t=p.y*2.*PI/120.,h=0.;for(int i=0;i<2;i++){float f=t+float(i)*PI;h=max(h,strand(p.x,sin(f)*12.,13.,cos(f)));}return h;}
  vec2 gO; /* turns part coordinates back into whole-garment ones, so rays and ripples run on across the sleeves */
  float macro(vec2 p,int k,int m){
    if(m==1) return 5.*pow(.5+.5*cos(p.x*2.*PI/13.),.7);
    if(m!=0) return 0.;
    if(k==1){float x=abs(p.x);float h=braid(p);h=max(h,rope(vec2(x-96.,p.y)));h=max(h,rope(vec2(x-166.,-p.y)));
      float r=max(smoothstep(6.,0.,abs(x-62.)),max(smoothstep(6.,0.,abs(x-131.)),smoothstep(6.,0.,abs(x-201.))));return 11.*h+4.*r;}
    if(k==8){vec2 g=p+gO-vec2(500.,60.);float r=length(g);float f=abs(fract(atan(g.x,g.y)*8.+.5)*2.-1.);return r*.05*(1.-pow(f,1.5))*smoothstep(90.,260.,r);}
    if(k==9){float f=fract(length((p+gO-vec2(500.,40.))*vec2(1.,.9))/46.)*2.-1.;return 17.*sqrt(max(0.,1.-f*f*.96));}
    if(k==2) return 7.*pow(.5+.5*cos(p.x*2.*PI/24.),.6);
    if(k==7){vec2 q=vec2(p.x+p.y,p.x-p.y)/74.;vec2 f=abs(fract(q)-.5);float d=.5-max(f.x,f.y);return 12.*(1.-exp(-d*7.));}
    return 0.;}
  float fine(vec2 p,int k,int m){
    if(m==2||m==3) return 0.;
    if(m==5) return .8*sin((p.x+p.y)*.9);
    if(k==5) return m==1?stitch(p,7.)*1.1:noise(p*.42)*1.1+noise(p*.9)*.7;
    if(k>=8&&m==0) return stitch(p,6.)*.5;
    return stitch(p,(k==1||k==2)?9.:7.)*((k==1||k==2)?2.1:1.25);}
  float hgt(vec2 p,int k,int m){return macro(p,k,m)+fine(p,k,m);}
  vec3 lin(vec3 c){return pow(c,vec3(2.2));}
  void main(){
    vec2 uv=uView.xy+(v-.5)*uView.zw, P=uv*vec2(1000.,1150.); float alpha=1.,ao=1.; vec2 nb; vec2 p=P; int m=0;
    if(uCloth>.5){
      P=vec2(v.x*uAspect,v.y)*1000.; float w=(fbm(vec2(P.x*.0016,P.y*.0007))-.5)*420.+P.y*.10*sin(P.x*.002);
      float x=P.x+w; nb=vec2(cos(x*.021)*1.05+cos(x*.047+2.)*.4,(fbm(P*.003)-.5)*.5); ao=.55+.45*sin(x*.021+1.57)*.5+.22; p=P+vec2(w*.2,0.);
    } else {
      vec4 t=texture(uIds,uv); int id=int(t.r*255./8.+.5); alpha=t.g; if(alpha<.01||id==0){o=vec4(0.);return;}
      vec4 q=uPart[id]; m=int(q.w+.5); vec4 vol=texture(uVol,uv); nb=(vol.xy-.5)*6.; ao=vol.z;
      p=P-q.yz; float c=cos(q.x),s=sin(q.x); p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); if(m==0) p+=nb*3.;
      nb+=(vec2(fbm(P*.011),fbm(P*.011+40.))-.45)*.55;
    }
    gO=P-p; int k=uKnit; float e=.9,h=hgt(p,k,m);
    vec2 nd=uCloth>.5?vec2(noise(P*.9)-.5,noise(P*.9+9.)-.5)*.35:vec2(h-hgt(p+vec2(e,0.),k,m),h-hgt(p+vec2(0.,e),k,m))/e;
    vec3 col=lin(uBody),thr=lin(uThread); float metal=0.,cav=mix(.62,1.,clamp(fine(p,k,m)/1.5,0.,1.));
    if(uCloth>.5) cav=1.; if(k==1&&m==0) cav*=mix(.7,1.,smoothstep(0.,7.,macro(p,k,m)));
    if(m==1) {col=lin(uTrim);cav=mix(cav,1.,.5)*mix(.74,1.,macro(p,k,m)/5.);}
    if(m==5) col=lin(uTrim); if(m==2) {col=lin(uBody)*.7;cav=1.;}
    if(m==3) {col=thr;metal=1.;cav=1.;}
    if(k>=8&&m==0) {metal=.3;cav=mix(.9,1.,cav);}
    if(k==8&&m==0) cav*=mix(.6,1.,smoothstep(0.,.55,macro(p,k,m)/(length(P-vec2(500.,60.))*.05)));
    if(k==9&&m==0) cav*=mix(.6,1.,smoothstep(3.,12.,macro(p,k,m)));
    if(k==10&&m==0){vec2 q=p/8.5;q.x+=.5*mod(floor(q.y),2.);vec2 c=floor(q),f=fract(q)-.5;float a=smoothstep(.5,.4,length(f));
      nd=(vec2(hash(c),hash(c+7.3))-.5)*3.4*a;cav=mix(.5,1.,a);metal=.95*a;}
    if(k==2&&m==0) cav*=mix(.55,1.,macro(p,k,m)/7.);
    if(m==0&&k==3){float a=texture(uTile,p/170.).a;col=mix(col,thr,a*.85);metal=a*.35;}
    if(m==0&&k==4){vec2 q=vec2(p.x/118.,p.y/176.);vec2 f=abs(fract(q+.5)-.5);float d=f.x+f.y;col=mix(col,lin(uTrim),smoothstep(.505,.495,d));
      vec2 g=abs(fract(q)-.5);float l=abs(g.x+g.y-.5);float a=smoothstep(.016,.008,l);col=mix(col,thr,a);metal=a*.3;}
    if(k==6&&(m==0||m==4)){float y=P.y;float a=step(438.,y)*step(y,520.);float b=step(426.,y)*step(y,434.)+step(524.,y)*step(y,532.);col=mix(col,lin(uTrim),a);col=mix(col,thr,clamp(b,0.,1.));metal=b*.3;}
    if(uCloth<.5&&uPlace.w>.5&&(m==0||m==4)){
      vec2 d=(P-uPlace.xy)/vec2(uPlace.z,uPlace.z*1.106)*.5+.5+nb*.006;
      if(d.x>0.&&d.x<1.&&d.y>0.&&d.y<1.){vec4 t=texture(uDecal,d);float a=t.a;
        if(uSatin==1){float ex=.006;vec2 g=vec2(texture(uDecal,d-vec2(ex,0.)).a-texture(uDecal,d+vec2(ex,0.)).a,texture(uDecal,d-vec2(0.,ex)).a-texture(uDecal,d+vec2(0.,ex)).a);
          float s=sin((P.x+P.y*.45)*1.6);nd=mix(nd,vec2(s*.3,s*.14)-g*1.1,a);col=mix(col,thr,a);metal=max(metal,a*.55);cav=mix(cav,.88+.12*s,a);}
        else {vec3 c=a>0.?t.rgb/a:t.rgb;col=mix(col,lin(c),a);nd*=1.-.55*a;cav=mix(cav,1.,a*.6);}}}
    vec3 N=normalize(vec3(-(nb*.62+nd*.34),1.)); N.xy=-N.xy;
    vec2 at=uCloth>.5?v:uv; vec3 L=normalize(vec3(uLight.xy-at,uLight.z)),L2=normalize(vec3(.75,-.1,.5)),V=vec3(0.,0.,1.);
    float d=max((dot(N,L)+.22)/1.22,0.),d2=max(dot(N,L2),0.); float sp=pow(max(dot(N,normalize(L+V)),0.),mix(14.,34.,metal));
    float rim=pow(1.-N.z,2.2);
    vec3 c=col*(d*1.36*vec3(1.)+d2*.26*vec3(1.)+.13)*cav*ao;
    c+=(col*(uCloth>.5?1.6:.7)+(uCloth>.5?.0:.03))*rim*.55*ao*(.4+d); c+=sp*mix(uCloth>.5?col*.5:vec3(.018),col*1.5+(k==10&&m==0?.55:.06),metal)*ao;
    c=c/(1.+c*.22); o=vec4(pow(c,vec3(1./2.2)),1.)*alpha;
  }`;

  let gl, cv, U, tex = {}, lastShape, lastTile, lastDecal;
  function init() {
    cv = document.createElement('canvas');
    gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) return false;
    const pr = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return gl = null, false; }
      gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(pr, n);
    ['uIds', 'uVol', 'uTile', 'uDecal'].forEach((n, i) => {
      tex[n] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]);
      const f = i ? gl.LINEAR : gl.NEAREST, w = i === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.uniform1i(U(n), i);
    });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    lastShape = lastTile = lastDecal = null;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = undefined; setTimeout(() => dispatchEvent(new Event('garment-repaint')), 300); });
    return true;
  }
  const rgb = h => [1, 3, 5].map(i => parseInt((h || '#000000').slice(i, i + 2), 16) / 255);
  const SERIF = '"Bodoni Moda", Didot, Georgia, serif';

  /* ---------- house artwork: crest, woven tile, lettering ---------- */
  function lozenge(c, x, y, rx, ry) { c.beginPath(); c.moveTo(x, y - ry); c.lineTo(x + rx, y); c.lineTo(x, y + ry); c.lineTo(x - rx, y); c.closePath(); }
  function wheat(c, x, y, len, dir) {
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dir * len * .32, y - len * .45, x + dir * len * .1, y - len); c.stroke();
    for (let i = 1; i < 7; i++) {
      const t = i / 7, px = x + 2 * (1 - t) * t * dir * len * .32 + t * t * dir * len * .1, py = y - 2 * (1 - t) * t * len * .45 - t * t * len;
      for (const o of [-1, 1]) { c.beginPath(); c.ellipse(px + o * len * .055, py - len * .03, len * .032, len * .082, o * .55, 0, 7); c.fill(); }
    }
  }
  function crest(c, x, y, r) {
    c.lineWidth = r * .05; lozenge(c, x, y, r * .66, r * .8); c.stroke(); c.lineWidth = r * .02; lozenge(c, x, y, r * .55, r * .67); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `${r * .8}px ${SERIF}`; c.fillText(brandInitial, x, y + r * .25);
    c.lineWidth = r * .03; wheat(c, x - r * .2, y + r * .86, r * 1.25, -1.9); wheat(c, x + r * .2, y + r * .86, r * 1.25, 1.9);
  }
  function tile() {
    const c = scratch(256, 256); c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center';
    const put = (x, y, f) => { for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) f(x + dx, y + dy); };
    c.lineWidth = 5; put(64, 64, (x, y) => { lozenge(c, x, y, 50, 58); c.stroke(); c.font = `62px ${SERIF}`; c.fillText(brandInitial, x, y + 20); });
    put(192, 192, (x, y) => { lozenge(c, x, y, 50, 58); c.stroke(); c.font = `62px ${SERIF}`; c.fillText(brandInitial, x, y + 20); });
    c.lineWidth = 3; for (const [a, b] of [[192, 64], [64, 192]]) put(a, b, (x, y) => { wheat(c, x - 6, y + 40, 76, -1); wheat(c, x + 6, y + 40, 76, 1); });
    return c.canvas;
  }
  function decal(spec, img) {
    const c = scratch(512, 512); c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center';
    if (spec.emblem === 'crest') crest(c, 256, 250, 205);
    else if (spec.emblem === 'art' && img) { const k = Math.min(500 / img.width, 500 / img.height); c.drawImage(img, 256 - img.width * k / 2, 256 - img.height * k / 2, img.width * k, img.height * k); }
    else if (spec.emblem === 'name' || spec.emblem === 'text') {
      const words = ((spec.emblem === 'name' ? brandName : spec.text) || '').trim().split(/\s+/), lines = words.length > 3 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words;
      c.font = `100px ${SERIF}`; const f = Math.min(190, 100 * 490 / Math.max(1, ...lines.map(l => c.measureText(l).width)), 470 / lines.length);
      c.font = `${f}px ${SERIF}`; lines.forEach((l, i) => c.fillText(l, 256, 256 + f * .33 + (i - (lines.length - 1) / 2) * f));
    }
    return c.canvas;
  }

  const arts = new Map();
  function art(src) {
    if (!src) return null;
    if (!arts.has(src)) { const i = new Image(); arts.set(src, { i, ok: false }); i.onload = () => { arts.get(src).ok = true; dispatchEvent(new Event('garment-repaint')); }; i.src = src; }
    const a = arts.get(src); return a.ok ? a.i : null;
  }
  const up = (unit, src, w, h) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit > 1);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };

  function draw(spec, o = {}) {
    if (gl === undefined && !init()) gl = null;
    if (!gl) return null;
    const w = o.cloth ? o.w : W, h = o.cloth ? o.h : H;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    if (!o.cloth) {
      const type = SHAPES[spec.type] ? spec.type : 'sweater';
      if (lastShape !== type) { const g = shape(type); up(0, g.ids, W, H); up(1, g.vol, LW, LH); gl.uniform4fv(U('uPart'), g.info); lastShape = type; }
      if (lastTile !== brandInitial) { up(2, tile()); lastTile = brandInitial; }
      const img = spec.emblem === 'art' ? art(spec.art) : null, on = spec.emblem && spec.emblem !== 'none' && (spec.emblem !== 'art' || img);
      const key = on ? [spec.emblem, spec.text, spec.emblem === 'art' ? spec.art : '', brandName, brandInitial].join('|') : lastDecal;
      if (on && key !== lastDecal) { up(3, decal(spec, img)); lastDecal = key; }
      const mid = spec.place === 'center', size = (spec.size || 50) / 50;
      gl.uniform4f(U('uPlace'), mid ? 500 : 608, mid ? (spec.type === 'hoodie' ? 600 : 520) : 410, (mid ? 135 : 50) * size, on ? 1 : 0);
      gl.uniform1i(U('uSatin'), spec.emblem === 'art' ? 0 : 1);
    }
    const vw = o.view || [.5, .5, 1];
    gl.uniform4f(U('uView'), vw[0], vw[1], vw[2], vw[3] || vw[2]);
    gl.uniform3fv(U('uBody'), rgb(spec.body)); gl.uniform3fv(U('uTrim'), rgb(spec.trim)); gl.uniform3fv(U('uThread'), rgb(spec.thread));
    const l = o.light || [.12, -.05]; gl.uniform3f(U('uLight'), l[0], l[1], .62);
    gl.uniform1i(U('uKnit'), KNITS[spec.knit] || 0); gl.uniform1f(U('uCloth'), o.cloth ? 1 : 0); gl.uniform1f(U('uAspect'), w / h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return cv;
  }

  /* Paint a spec into a visible 2D canvas. Falls back to flat shapes where WebGL2 is missing. */
  function paint(canvas, spec, o = {}) {
    const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    const src = draw(spec, { ...o, w, h }); c.clearRect(0, 0, w, h); c.imageSmoothingQuality = 'high';
    if (src) {
      c.save(); if (!o.cloth && !o.view) { c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = w * .05; c.shadowOffsetY = h * .022; }
      c.drawImage(src, 0, 0, w, h); c.restore(); return;
    }
    if (o.cloth) { c.fillStyle = spec.body; c.fillRect(0, 0, w, h); return; }
    c.save(); c.scale(w / W, h / H); c.lineWidth = 2;
    for (const p of SHAPES[spec.type] || SHAPES.sweater) {
      c.fillStyle = p.mat === 'rib' ? spec.trim : p.mat === 'lining' ? '#111' : spec.body; c.strokeStyle = spec.thread; drawPart(c, p, 0); drawPart(c, p, 1);
    }
    c.restore();
  }
  return {
    paint, RATIO: 1.04,
    setBrand(n) { brandName = n || 'Maison'; brandInitial = (brandName.replace(/^(maison|house of|the|le|la)\s+/i, '').trim()[0] || 'M').toUpperCase(); lastTile = lastDecal = null; }
  };
})();
