// 3D dala: ekin 20 soniyada unib chiqib pishadi, o'rtada shamol va yomg'ir. Tashqi kutubxonasiz, WebGL2.
"use strict";
const E3 = (() => {
  const DAVR = 20, SON = 20; // soniya; har uchning sonlari
  // ---------- vektor ----------
  const qosh = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], kop = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const kes = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], bir = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const yon = (az, el) => [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
  const rang = h => typeof h === "string" ? [1, 3, 5].map(k => (parseInt(h.slice(k, k + 2), 16) / 255) ** 2.2) : h;
  const tasodif = s => () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cheg = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sil = (a, b, x) => { const t = cheg((x - a) / (b - a)); return t * t * (3 - 2 * t); }, ara = (a, b, t) => a + (b - a) * t;

  // ---------- o'simlik yasagich ----------
  // Har bo'lakning tutash nuqtasi (q), chiqish vaqti (b), o'sish davomi (d), rangi o'zgarishi (r) va to'kilishi (x) bor.
  class Yasa {
    constructor(q, seed) { this.v = []; this.i = []; this.q = q; this.r = tasodif(seed); this.n = 0; } // q: 1 yaqindagi batafsil, 0 uzoqdagi sodda
    uch(p, n, q, c1, c2, o) { this.v.push(...p, ...n, ...q, ...c1, ...c2, o.b ?? 0, o.d ?? .2, o.r ?? .85, o.x ?? 2, o.f ?? 0); return this.n++; }
    tr(a, b, c) { this.i.push(a, b, c); }
    ora(a, b) { return a + (b - a) * this.r(); }
    // novda: pts nuqtalari bo'ylab naycha. piv berilmasa har kesim o'z o'qidan yo'g'onlashadi (asosiy poya)
    novda(pts, rad, o = {}) {
      const S = Math.max(3, o.s ? (this.q ? o.s : o.s >> 1) : this.q ? 5 : 3), N = pts.length, c1 = rang(o.c1 ?? "#5a8f35"), c2 = rang(o.c2 ?? o.c1 ?? "#5a8f35"), R = typeof rad === "function" ? rad : () => rad, st = this.n;
      let u = null; for (let k = 0; k < N; k++) {
        const t = bir(qosh(pts[Math.min(N - 1, k + 1)], pts[Math.max(0, k - 1)], -1)); u = u ? bir(qosh(u, t, -(u[0] * t[0] + u[1] * t[1] + u[2] * t[2]))) : bir(kes(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); const w = kes(t, u), f = k / (N - 1);
        for (let j = 0; j < S; j++) { const a = j / S * 6.2832, n = qosh(kop(u, Math.cos(a)), w, Math.sin(a)), r = R(f, k) * (o.lump ? o.lump(k, a) : 1), m = o.soya ? o.soya(k, j) : 1; this.uch(qosh(pts[k], n, r), n, o.piv ?? pts[k], kop(c1, m), kop(c2, m), o); }
      }
      for (let k = 0; k < N - 1; k++) for (let j = 0; j < S; j++) { const a = st + k * S + j, b = st + k * S + (j + 1) % S; this.tr(a, b, a + S); this.tr(b, b + S, a + S); }
    }
    egri(p, az, el, L, bukil, n) { const o = [p]; let q = p; for (let k = 0; k < n; k++) { q = qosh(q, yon(az, el - bukil * ((k + .5) / n) ** 1.3), L / n); o.push(q); } return o; } // egiluvchi chiziq
    // tasma: g'alla bargi (o'rtasi botiq)
    tasma(p, az, el, L, w, bukil, o = {}) {
      const N = this.q ? o.n ?? 6 : 3, pt = this.egri(p, az, el, L, bukil, N), c1 = rang(o.c1 ?? "#4f8a2e"), c2 = rang(o.c2 ?? "#cdb064"), y = [-Math.sin(az), 0, Math.cos(az)], st = this.n;
      for (let k = 0; k <= N; k++) { const f = k / N, t = bir(qosh(pt[Math.min(N, k + 1)], pt[Math.max(0, k - 1)], -1)), n = bir(kes(y, t)), nn = n[1] < 0 ? kop(n, -1) : n, h = w * .5 * (f < .2 ? .55 + 2.25 * f : Math.max(.02, 1 - ((f - .2) / .8) ** 2.2)); for (const s of [-1, 0, 1]) this.uch(qosh(qosh(pt[k], y, s * h), nn, s ? h * .35 : 0), bir(qosh(nn, y, s * -.35)), p, kop(c1, s ? 1 : 1.25), kop(c2, s ? 1 : 1.12), { f: f * .6, ...o }); }
      for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const a = st + k * 3 + j; this.tr(a, a + 1, a + 3); this.tr(a + 1, a + 4, a + 3); }
    }
    // yaproq: keng barg, sh(a) shakli. band uzunligi bilan
    yaproq(p, az, el, band, R, sh, o = {}) {
      const c1 = rang(o.c1 ?? "#4c8a2c"), c2 = rang(o.c2 ?? "#b9a53e"), y = [-Math.sin(az), 0, Math.cos(az)], piv = o.piv ?? p, ig = o.igil ?? .5; let c = p;
      if (band > .004) { const q = this.egri(p, az, el, band, .35, this.q ? 3 : 2); this.novda(q, R * .035 + .0006, { ...o, piv, s: 4, c1: o.cb ?? o.c1 ?? "#6a9a44", c2: o.c2 }); c = q.at(-1); }
      const u = yon(az, -(o.til ?? .35)), n = bir(kes(y, u)), up = n[1] < 0 ? kop(n, -1) : n, S = this.q ? o.k ?? 18 : Math.max(6, (o.k ?? 18) >> 1), st = this.n, os = { f: .5, ...o };
      this.uch(c, up, piv, kop(c1, 1.2), kop(c2, 1.15), os);
      for (const [g, m] of this.q ? [[.55, 1.05], [1, .92]] : [[1, .95]]) for (let k = 0; k <= S; k++) { const a = -Math.PI + k / S * 6.2832, r = R * sh(a) * g, x = Math.cos(a) * r, z = Math.sin(a) * r, h = -ig * (x * x + z * z) / R * .8 + Math.abs(z) * .16, nn = bir(qosh(qosh(up, u, ig * x / R * 1.2), y, ig * z / R * 1.2 - Math.sign(z) * .14)), v = this.q && k % 2 ? 1.08 : .82; this.uch(qosh(qosh(qosh(c, u, x), y, z), up, h), nn, piv, kop(c1, m * v), kop(c2, m * v), { ...os, f: os.f * g }); }
      for (let k = 0; k < S; k++) { this.tr(st, st + 1 + k, st + 2 + k); if (this.q) { const a = st + 1 + k, b = a + S + 1; this.tr(a, b, a + 1); this.tr(a + 1, b, b + 1); } }
      return c;
    }
    // shar: don, meva, tuganak. ax o'q yo'nalishi, r yo'g'onligi, l yarim uzunligi, rn(u,a) naqsh
    shar(c, ax, r, l, o = {}) {
      const A = Math.max(4, this.q ? o.s ?? 8 : (o.s ?? 8) >> 1), B = Math.max(3, this.q ? o.h ?? 6 : (o.h ?? 6) >> 1), c1 = rang(o.c1 ?? "#6a9a3a"), c2 = rang(o.c2 ?? "#d8b45a"), t = bir(ax), u = bir(kes(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = kes(t, u), st = this.n, piv = o.piv ?? c;
      for (let j = 0; j <= B; j++) { const g = j / B * Math.PI, z = -Math.cos(g), s = Math.sin(g); for (let k = 0; k <= A; k++) { const a = k / A * 6.2832, e = qosh(kop(u, Math.cos(a)), w, Math.sin(a)), q = o.lump ? o.lump(j / B, a) : 1, m = o.rn ? o.rn(j / B, a) : 1, kr = typeof m === "number" ? [kop(c1, m), kop(c2, m)] : m.map(rang); this.uch(qosh(qosh(c, t, z * l * (o.lz ?? 1)), e, s * r * q), bir(qosh(kop(t, z / l), e, s / r)), piv, kr[0], kr[1], o); } }
      for (let j = 0; j < B; j++) for (let k = 0; k < A; k++) { const a = st + j * (A + 1) + k, b = a + A + 1; this.tr(a, a + 1, b); this.tr(a + 1, b + 1, b); }
    }
    gul(c, ax, n, L, w, c1, o = {}) { // gulbarglar
      const t = bir(ax), u = bir(kes(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), y = kes(t, u), k1 = rang(c1), k2 = rang(o.c2 ?? c1), och = o.och ?? .35;
      for (let k = 0; k < n; k++) { const a = (k + (o.sur ?? 0)) / n * 6.2832, e = qosh(kop(u, Math.cos(a)), y, Math.sin(a)), s = kes(t, e), d = bir(qosh(e, t, och)), m = qosh(c, d, L * .55), z = qosh(qosh(c, d, L), t, -L * .12), nn = bir(qosh(t, e, -och)), i = [[c, .75], [qosh(m, s, w), 1], [qosh(m, s, -w), 1], [z, 1.05]].map(([p, m]) => this.uch(p, nn, o.piv ?? c, kop(k1, m), kop(k2, m), { f: .3, ...o })); this.tr(i[0], i[1], i[2]); this.tr(i[1], i[3], i[2]); }
    }
    ildiz(chuq, tur, o = {}) { // tuproq kesimida ko'rinadi: 0 popuk, 1 o'q ildiz
      if (!this.q) return; const c = "#cbb590", n = tur ? 9 : 12, op = { b: 0, d: .4, c1: c, c2: "#a58f68", ...o };
      if (tur) this.novda(this.egri([0, 0, .004], 1.57, -1.5, chuq, .0, 5).map((p, k) => [p[0] + (k % 2 ? .006 : -.004) * k * chuq * 2, p[1], .006]), f => .007 * (1 - f * .85) * (o.y ?? 1), { ...op, piv: [0, 0, 0] });
      for (let k = 0; k < n; k++) { const h = tur ? -chuq * (.08 + .75 * k / n) : 0, s = k % 2 ? 1 : -1, az = s > 0 ? this.ora(.1, .9) : this.ora(2.2, 3.0), L = chuq * (tur ? .55 : this.ora(.6, 1.1)); this.novda(this.egri([0, h, .006], az, tur ? -.35 : -this.ora(.5, 1.45), L, .5, 5).map(p => [p[0], p[1], .006 + this.r() * .004]), f => .0016 * (1 - f * .7), { ...op, s: 3, b: .04 + k * .02, piv: [0, h, 0] }); }
    }
    urug([r, l, c, y = -.035]) { // tuproqdagi urug' va undan chiqqan nish
      this.shar([0, y, .006], [1, .35, 0], r, l, { b: -1, d: .1, x: .3, c1: c, c2: c, s: 10, h: 8, rn: (z, a) => .85 + .2 * Math.abs(Math.sin(a * 2)) }); this.novda([[0, y, .008], [.002, y * .5, .008], [0, 0, .004], [0, .012, 0]], .0014, { piv: [0, y, .008], b: 0, d: .05, x: .5, c1: "#e4e6bd", c2: "#e4e6bd" }); this.novda([[0, y, .009], [-.003, y - .02, .009], [.002, y - .05, .009]], f => .0011 * (1 - .6 * f), { piv: [0, y, .009], b: 0, d: .06, c1: "#efe8d2", c2: "#cbb590" });
    }
    tayyor() { return { v: new Float32Array(this.v), i: new Uint32Array(this.i) }; }
  }

  // ---------- shaderlar ----------
  const UMUM = `#version 300 es
  precision highp float; uniform float G,H,T,W,hE,hP,uS,uR,uN; uniform vec3 L,EY; uniform vec2 WD;
  float hsh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int k=0;k<5;k++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  vec3 ufq(){return mix(vec3(.47,.60,.73),vec3(.33,.37,.40),uS);}
  vec3 tus(vec3 c){c*=1.12;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
  const OSIMLIK = `
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 q; layout(location=3) in vec3 c1; layout(location=4) in vec3 c2; layout(location=5) in vec4 b; layout(location=6) in float e; layout(location=7) in vec4 I; layout(location=8) in vec2 J;
  uniform mat4 VP,SP; out vec3 wp,wn,col,lp; out vec4 sp; out float ao,yer;
  void osimlik(){
    float g=clamp(G*1.05-J.x*.05,0.,1.),h=pow(clamp(g/hE,0.,1.),hP),k=mix(.3,1.,h); vec3 Q=q.y<0.?q:q*vec3(k,h,k);
    float s=smoothstep(b.x,b.x+b.y,g)*(1.-smoothstep(b.w,b.w+.06,g)); if(g<.004&&b.x>-.5)s=0.; vec3 v=Q+(p-q)*s;
    v+=n*e*W*.016*sin(T*8.+dot(p,vec3(37.,21.,29.))+I.z*9.)*s; float cs=cos(I.z),sn=sin(I.z); mat2 R=mat2(cs,sn,-sn,cs);
    v.xz=R*v.xz; v*=I.w; vec3 N=n; N.xz=R*N.xz; float y=max(v.y,0.),a=pow(y/H,1.5)*H; vec2 o=I.xy;
    float gu=.5+.5*sin(dot(o,WD)*1.7-T*2.9+sin(dot(o,WD.yx)*.9)*1.2),kk=a*(W*(.07+.36*gu*gu)+.03*sin(T*6.3+o.x*5.+o.y*3.)*W); v.xz+=WD*kk; v.y-=kk*kk/(2.*max(y,.06));
    wp=v+vec3(o.x,0.,o.y); wn=N; col=mix(c1,c2,smoothstep(b.z,b.z+.13,g+(J.y-.5)*.06))*(.8+.4*J.y)*mix(vec3(1.1,1.,.82),vec3(.9,1.,1.04),fract(J.x*7.)); lp=p; ao=clamp(y/(H*h+.03),0.,1.); yer=q.y<0.?1.:0.;
  }`;
  const VS = UMUM + OSIMLIK + `void main(){osimlik();sp=SP*vec4(wp,1.);gl_Position=VP*vec4(wp,1.);}`;
  const VSS = UMUM + OSIMLIK + `void main(){osimlik();gl_Position=SP*vec4(wp,1.);}`, FSS = `#version 300 es
  precision mediump float; void main(){}`;
  const SOYA = `uniform highp sampler2DShadow SM; float soya(vec4 s,float bi){vec3 c=s.xyz*.5+.5;if(c.x<.01||c.y<.01||c.x>.99||c.y>.99||c.z>1.)return 1.;float r=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)r+=texture(SM,vec3(c.xy+vec2(x,y)/uN*1.1,c.z-bi));return r/9.;}`;
  const FS = UMUM + SOYA + `
  in vec3 wp,wn,col,lp; uniform float tup; in vec4 sp; in float ao,yer; out vec4 o;
  void main(){
    vec3 N=normalize(wn); vec3 V=normalize(EY-wp); if(dot(N,V)<0.)N=-N; float d=dot(N,L),sh=soya(sp,.0022); if(yer>.5)sh=.75; float qu=mix(1.,.28,uS);
    float A=yer>.5||tup>.5?.85:mix(.34,1.,pow(ao,.8)); vec3 sky=mix(vec3(.52,.62,.74),vec3(.46,.5,.54),uS)*(.62+.38*N.y),bo=vec3(.20,.16,.10)*(.5-.5*N.y);
    vec3 cc=mix(vec3(dot(col,vec3(.3,.6,.1))),col,.8)*(.74+.34*ns(lp.xy*70.+lp.z*55.)+.2*ns(lp.zy*vec2(420.,300.)+lp.x*330.)); if(tup>.5)cc=mix(vec3(.13,.082,.048),vec3(.265,.185,.115),fract(dot(col,vec3(9.))))*(.7+.6*ns(lp.xz*260.))*mix(1.,.5,uR); vec3 c=cc*((sky+bo)*A*.66+vec3(2.05,1.76,1.34)*qu*sh*(max(d,0.)*.9+max(-d,0.)*.55*vec3(1.05,1.15,.55)*(1.-yer)));
    float s=pow(max(dot(N,normalize(L+V)),0.),28.); c+=vec3(1.,.96,.86)*s*sh*(.07+.35*uR)*mix(1.,.5,uS); c=mix(c,c*vec3(.86,.9,.9),uR*.4);
    float f=1.-exp(-max(length(EY-wp)-2.,0.)*.007*(1.+1.6*uS)); o=vec4(tus(mix(c,ufq(),f)),1.);
  }`;
  const VT = UMUM + `layout(location=0) in vec3 p; uniform mat4 VP,SP; out vec3 wp; out vec4 sp; void main(){wp=p;sp=SP*vec4(p,1.);gl_Position=VP*vec4(p,1.);}`;
  const FT = UMUM + SOYA + `
  in vec3 wp; in vec4 sp; out vec4 o; uniform float qa,suv,kes,dU; uniform vec3 cv; uniform float cq;
  void main(){
    float dv=length(EY-wp),qu=mix(1.,.28,uS),ho=uR; vec3 c,N=vec3(0,1,0); float sh=1.;
    if(kes>.5){ vec2 u=wp.xy; float t=fb(u*vec2(11.,15.)),g=.5*ns(u*150.)+.3*ns(u*330.+3.)+.2*ns(u*720.),y=-wp.y/dU; c=mix(vec3(.085,.052,.03),vec3(.215,.142,.08),smoothstep(.1,1.05,y+t*.45-.2)); c*=.45+1.05*t; c*=.55+.9*g; c*=1.-.3*smoothstep(.5,.85,fb(u*vec2(34.,46.)+t*2.))*(1.-smoothstep(.3,1.2,y));
      vec2 tc=u*13.,ti=floor(tc),tf=fract(tc)-.5; float th=hsh(ti+3.); vec2 td=(tf-(vec2(hsh(ti+7.),hsh(ti+11.))-.5)*.5)*vec2(1.,1.35); float tr=.07+.11*hsh(ti+5.)+.03*sin(atan(td.y,td.x)*3.+th*40.); float to=step(.78,th)*(1.-smoothstep(tr-.03,tr,length(td))); c=mix(c,vec3(.23,.195,.155)*(.6+.6*g)*(1.+td.y*1.6),to*.9); c*=mix(1.,.55,ho*smoothstep(.45,.0,y)); N=normalize(vec3((t-.5)*.9,(g-.5)*.6,1.)); sh=.85; }
    else { sh=soya(sp,.0012); float r=cos(wp.x/qa*6.2832),e=1.-smoothstep(4.,16.,dv),t=fb(wp.xz*7.),g=ns(wp.xz*65.); float am=qa>.3?.55:.16;
      N=normalize(vec3(sin(wp.x/qa*6.2832)*am*e+(ns(wp.xz*30.)-.5)*.9*e,1.,(ns(wp.zx*30.+9.)-.5)*.9*e)); c=mix(vec3(.13,.082,.048),vec3(.265,.185,.115),t*.75+.2*r*e)*mix(.78,1.2,g); c*=mix(1.,.5,ho);
      float pa=smoothstep(cq*.75,cq*1.6,-wp.z+abs(wp.x)*.25+(t-.5)*2.); c=mix(c,cv*(.45+.8*fb(wp.xz*vec2(3.,2.)))*(.75+.35*smoothstep(-.4,.6,r)),pa*smoothstep(.06,.4,G)*.94); }
    float d=max(dot(N,L),0.); vec3 sky=mix(vec3(.52,.62,.74),vec3(.46,.5,.54),uS); vec3 k=c*(sky*.72+vec3(2.05,1.76,1.34)*qu*sh*d);
    if(kes<.5){ vec3 V=normalize(EY-wp); float pu=max(suv,ho*.55*smoothstep(.5,.62,fb(wp.xz*2.3)+.1*ho)); float rp=.03+.07*W; vec3 M=normalize(vec3((ns(wp.xz*16.+T*1.6)-.5)*rp*2.,1.,(ns(wp.zx*16.-T*1.3)-.5)*rp*2.)); vec3 R=reflect(-V,M); float fr=.06+.94*pow(1.-max(dot(V,M),0.),4.); vec3 rs=mix(ufq(),mix(vec3(.17,.38,.68),vec3(.3,.34,.38),uS),clamp(R.y*1.6,0.,1.)); k=mix(k,mix(k*.55,rs,fr)+vec3(1.3,1.2,1.)*pow(max(dot(R,L),0.),180.)*qu*sh,pu*(1.-smoothstep(cq*1.2,cq*2.,-wp.z))); }
    float f=1.-exp(-max(dv-2.,0.)*.007*(1.+1.6*uS)); o=vec4(tus(mix(k,ufq(),f)),1.);
  }`;
  const VO = `#version 300 es
  out vec2 u; void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(u,1.,1.);}`;
  const FO = UMUM + `in vec2 u; out vec4 o; uniform mat4 IV;
  void main(){
    vec4 a=IV*vec4(u,1.,1.); vec3 r=normalize(a.xyz/a.w-EY); vec3 c=mix(ufq(),mix(vec3(.13,.33,.66),vec3(.20,.235,.27),uS),pow(clamp(r.y*1.5,0.,1.),.6)); float s=max(dot(r,L),0.); c+=(vec3(1.,.8,.5)*pow(s,8.)*.25+vec3(6.)*smoothstep(.9994,.9998,s))*(1.-uS);
    if(r.y>.0){vec2 q=r.xz/(r.y+.16)*1.1+T*.018*WD*(1.+uS); float f=fb(q),f2=fb(q+.13); float k=smoothstep(mix(.52,.22,uS),mix(.82,.62,uS),f); vec3 b=mix(vec3(1.02),vec3(.42,.45,.49),uS)*(.72+.6*clamp((f-f2)*3.+.5,0.,1.)); c=mix(c,b,k*smoothstep(.0,.16,r.y)*.94);}
    float z=atan(r.x,-r.z),m=.035+.075*fb(vec2(z*2.2+3.,1.))+.02*fb(vec2(z*9.,4.)); if(r.y<m){float qr=smoothstep(m-.03,m,r.y)*smoothstep(.075,.1,m); c=mix(mix(vec3(.33,.42,.52),vec3(.8,.84,.88),qr),ufq(),.45+.25*uS);}
    float d=.010+.022*ns(vec2(z*70.,2.))*ns(vec2(z*13.,8.))+.006*ns(vec2(z*220.,5.)); if(r.y<d)c=mix(vec3(.075,.13,.06),ufq(),.32+.2*uS)*(.8+.4*ns(vec2(z*260.,r.y*600.))); if(r.y<.0)c=mix(vec3(.2,.27,.12),ufq(),.5);
    o=vec4(tus(c),1.);
  }`;
  const VY = `#version 300 es
  precision highp float; uniform mat4 VP; uniform float T,W,q2; uniform vec3 MK; uniform vec2 WD; out float al;
  float h(float n){return fract(sin(n*127.1)*43758.5453);} void main(){float k=float(gl_VertexID>>1),u=float(gl_VertexID&1);vec3 p=vec3(h(k)-.5,fract(h(k+.37)-T*(2.1+h(k+.7)*.7)),h(k+.13)-.6)*vec3(q2*2.2,q2*1.6,q2*2.2);p.xz+=WD*(p.y*-.0)+WD*W*(-.22)*(q2*1.6-p.y)*-1.;vec3 d=vec3(WD.x*W*.22,-1.,WD.y*W*.22)*.045*q2;gl_Position=VP*vec4(MK+p+d*u-vec3(0.,.02,0.),1.);al=u*.5+.12;}`;
  const FY = `#version 300 es
  precision mediump float; in float al; uniform float kuch; out vec4 o; void main(){o=vec4(.82,.88,.95,al*kuch*.62);}`;

  // ---------- matritsa ----------
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const qara = (e, t) => { const z = bir(qosh(e, t, -1)), x = bir(kes([0, 1, 0], z)), y = kes(z, x), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x, e), -d(y, e), -d(z, e), 1]); };
  const persp = (f, a, n, z) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); };
  const orto = (r, n, z) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (z - n), 0, 0, 0, -(z + n) / (z - n), 1]);
  const tesk = m => { const o = new Float32Array(16), a = [...m], b = Array.from({ length: 16 }, (_, i) => +(i % 5 === 0)); for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[c * 4 + r]) > Math.abs(a[c * 4 + p])) p = r; for (let k = 0; k < 4; k++) { [a[k * 4 + c], a[k * 4 + p]] = [a[k * 4 + p], a[k * 4 + c]]; [b[k * 4 + c], b[k * 4 + p]] = [b[k * 4 + p], b[k * 4 + c]]; } const d = a[c * 4 + c]; for (let k = 0; k < 4; k++) { a[k * 4 + c] /= d; b[k * 4 + c] /= d; } for (let r = 0; r < 4; r++) if (r !== c) { const f = a[c * 4 + r]; for (let k = 0; k < 4; k++) { a[k * 4 + r] -= f * a[k * 4 + c]; b[k * 4 + r] -= f * b[k * 4 + c]; } } } o.set(b); return o; };

  // ---------- sahna ----------
  let sifat = 1, sekin = 0, kut = 0, gl, P, cv, S = null, sm, raf = 0, oxir = 0, onkadr = null; const SN = 2048, h = { t: 0, yur: true, yaw: .24, pit: .2, zum: 1, soat: 0 };
  function dastur(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let k = 0; k < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); k++) { const n = gl.getActiveUniform(p, k).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; }
  function boshla(canvas, kadr) {
    if (gl) return; const birinchi = !cv; cv = canvas; onkadr = kadr; gl = cv.getContext("webgl2", { antialias: true, powerPreference: "high-performance" }) || cv.getContext("webgl2"); if (!gl) throw new Error("Brauzer 3D ni o'chirib qo'ygan. Ko'pincha bunga xotira yetmagani sabab bo'ladi. Keraksiz dasturlarni yoping, brauzerni butunlay yopib qayta oching.");
    P = { o: dastur(VS, FS), s: dastur(VSS, FSS), t: dastur(VT, FT), f: dastur(VO, FO), y: dastur(VY, FY) }; P.bosh = gl.createVertexArray();
    sm = { t: gl.createTexture(), f: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, sm.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SN, SN); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sm.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sm.t, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!birinchi) return; let q = null; cv.addEventListener("pointerdown", e => { q = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }); cv.addEventListener("pointermove", e => { if (!q) return; h.yaw = cheg(h.yaw - (e.clientX - q[0]) * .006, -1.05, 1.05); h.pit = cheg(h.pit + (e.clientY - q[1]) * .005, .04, 1.1); q = [e.clientX, e.clientY]; if (!raf) chiz(); }); for (const k of ["pointerup", "pointercancel"]) cv.addEventListener(k, () => q = null);
    cv.addEventListener("wheel", e => { if (!e.ctrlKey && !cv.matches(":focus")) return; e.preventDefault(); h.zum = cheg(h.zum * 2 ** (e.deltaY / 500), .45, 1.8); if (!raf) chiz(); }, { passive: false }); // sahifa aylanishiga xalaqit bermaydi: avval sahnani bosish kerak
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); const id = S?.E; toxta(); gl = S = null; cv.addEventListener("webglcontextrestored", () => { boshla(cv, onkadr); if (id) { ekin(id); if (document.body.dataset.page === "ekin3d") yur(); } }, { once: true }); });
  }
  function qatlam(geo, ins) { // bitta shakl, ko'p nusxa
    const a = gl.createVertexArray(), B = [0, 1, 2].map(() => gl.createBuffer()); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, B[0]); gl.bufferData(gl.ARRAY_BUFFER, geo.v, gl.STATIC_DRAW);
    let o = 0; [3, 3, 3, 3, 3, 4, 1].forEach((n, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, SON * 4, o * 4); o += n; });
    gl.bindBuffer(gl.ARRAY_BUFFER, B[1]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ins), gl.STATIC_DRAW); for (const [k, n, s] of [[7, 4, 0], [8, 2, 4]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 24, s * 4); gl.vertexAttribDivisor(k, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B[2]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.i, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, B, n: geo.i.length, k: ins.length / 6 };
  }
  function ekin(E) { // yangi ekin sahnasi
    if (S) { for (const q of S.q) { q.B.forEach(b => gl.deleteBuffer(b)); gl.deleteVertexArray(q.a); } gl.deleteBuffer(S.tb); gl.deleteVertexArray(S.ta); }
    const r = tasodif(E.id.length * 97 + E.nom.length), H = E.H, uz = 1.95 * Math.max(H, .3) + .35, I = [], N = Math.round((E.n ?? 420) * 1.35), NY = E.ny ?? 46;
    for (let m = 0; I.length < N && m < 400; m++) { const z = -m * E.oraliq, w = uz * 1.05 + .7 * -z, K = Math.floor(w / E.qator); for (let k = -K; k <= K; k++) { const j = m ? 1 : .15; I.push([k * E.qator + (E.shax && m % 2 ? E.qator / 2 : 0) + (r() - .5) * E.oraliq * .35 * j, z + (r() - .5) * E.oraliq * .5 * (m ? 1 : 0) + (m ? 0 : .004), E.yonal ? r() * .8 - .4 : r() * 6.2832, .88 + r() * .24, r(), r()]); } }
    const cq = -(I.at(-1)?.[1] ?? -5); I.sort((a, b) => Math.hypot(a[0], a[1] - uz) - Math.hypot(b[0], b[1] - uz)); const q = [], yas = d => { const b = new Yasa(d, 11); E.yasa(b); if (d && E.urug) b.urug(E.urug); return b.tayyor(); };
    q.push(qatlam(yas(1), I.slice(0, NY).flat())); if (I.length > NY) q.push(qatlam(yas(0), I.slice(NY).flat()));
    const kb = new Yasa(0, 5); kb.shar([0, .0005, 0], [.15, 1, .1], .013, .0062, { b: -1, d: .1, r: 2, s: 12, h: 8, c1: "#7a5a3a", lump: (z, a) => 1 + .28 * Math.sin(a * 2 + z * 5) + .2 * Math.sin(a * 5 + z * 9) }); const kI = []; for (let k = 0; k < 2600; k++) { const z = -.012 - uz * 2.4 * r() ** 1.7; kI.push((r() - .5) * 2 * (uz + .7 * -z), z, r() * 6.2832, .12 + 1.0 * r() ** 5, r(), r()); } const kq = qatlam(kb.tayyor(), kI); kq.tup = 1; q.push(kq); // kesaklar
    const dU = Math.max(.16, E.chuq ?? .28) * 1.25, X = 90, Z = -110, ta = gl.createVertexArray(), tb = gl.createBuffer(); gl.bindVertexArray(ta); gl.bindBuffer(gl.ARRAY_BUFFER, tb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-X, 0, 0, X, 0, 0, -X, 0, Z, X, 0, 0, X, 0, Z, -X, 0, Z, -X, -4, 0, X, -4, 0, -X, 0, 0, X, -4, 0, X, 0, 0, -X, 0, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    S = { E, q, ta, tb, dU, cq, uz, uchb: q.reduce((a, x) => a + x.n / 3 * x.k, 0), cov: E.cov.map(rang) }; h.t = 0; kut = 0; h.yur = !matchMedia("(prefers-reduced-motion: reduce)").matches; h.zum = 1; h.yaw = .24; h.pit = .2; oxir = 0;
  }
  const osish = t => cheg((t - .7) / 17.5); // vaqt -> o'sish 0..1
  const havo = t => ({ bulut: sil(6.5, 9, t) * (1 - sil(13.2, 15.6, t)), shamol: ara(.13, 1, sil(7.2, 9.4, t) * (1 - sil(13, 15.5, t))), yomgir: sil(9.6, 10.6, t) * (1 - sil(12.7, 13.7, t)), nam: sil(9.9, 11.8, t) * (1 - .85 * sil(14, 18, t)) });
  function chiz() {
    if (!S || !gl) return; const { E } = S, d = sifat ? Math.min(2, Math.max(1.5, (devicePixelRatio || 1) * 1.5)) : 1, w = Math.round(cv.clientWidth * d), hh = Math.round(cv.clientHeight * d); if (!w || !hh) return; if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
    const G = osish(h.t), a = havo(h.t), hE = E.hE ?? .7, hP = E.hP ?? 1.35, ht = cheg(G * 1.05 / hE) ** hP, H = E.H, W = [.86, .51], L = bir([-.66, .54, .46]);
    const uz = ara(Math.min(.6, S.uz * .5), S.uz, sil(0, .85, ht)) * h.zum, yaw = h.yaw + Math.sin(h.soat * .3) * .13, m = [0, H * ht * .5 - S.dU * .16, -H * .12], ey = qosh(m, [Math.sin(yaw) * Math.cos(h.pit), Math.sin(h.pit), Math.cos(yaw) * Math.cos(h.pit)], uz); ey[1] = Math.max(.05, ey[1]);
    const V = qara(ey, m), VP = mul(persp(.68, w / hh, .03, 160), V), R = S.uz * 1.35, mk = [0, 0, -R * .55], SP = mul(orto(R, .1, R * 6), qara(qosh(mk, L, R * 3), mk));
    const T = h.soat, ber = (q, s) => { gl.useProgram(q.p); const u = q.u, f = (n, x) => u[n] && gl.uniform1f(u[n], x); f("G", G); f("H", H); f("T", T); f("W", a.shamol); f("hE", hE); f("hP", hP); f("uS", a.bulut); f("uR", a.nam); f("uN", SN); u.L && gl.uniform3fv(u.L, L); u.EY && gl.uniform3fv(u.EY, ey); u.WD && gl.uniform2fv(u.WD, W); u.VP && gl.uniformMatrix4fv(u.VP, false, VP); u.SP && gl.uniformMatrix4fv(u.SP, false, SP); u.SM && gl.uniform1i(u.SM, 0); return u; };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sm.f); gl.viewport(0, 0, SN, SN); gl.clear(gl.DEPTH_BUFFER_BIT); ber(P.s); const nusxa = tu => { for (const q of S.q) { gl.bindVertexArray(q.a); tu && gl.uniform1f(tu, q.tup ? 1 : 0); gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_INT, 0, q.k); } }; nusxa();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, hh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sm.t);
    let u = ber(P.f); gl.uniformMatrix4fv(u.IV, false, tesk(VP)); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(P.bosh); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    ber(P.o); nusxa(P.o.u.tup); u = ber(P.t); gl.uniform1f(u.qa, E.qator); gl.uniform1f(u.suv, E.suvli ? 1 - sil(.72, .84, G) : 0); gl.uniform1f(u.dU, S.dU); gl.uniform1f(u.cq, S.cq); const yt = sil(E.sariq ?? .82, 1, G); gl.uniform3fv(u.cv, S.cov[0].map((x, k) => ara(x, S.cov[1][k], yt))); gl.bindVertexArray(S.ta); gl.uniform1f(u.kes, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.uniform1f(u.kes, 1); gl.drawArrays(gl.TRIANGLES, 6, 6);
    if (a.yomgir > .01) { u = ber(P.y); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.kuch, a.yomgir); gl.uniform1f(u.q2, uz * 1.1); gl.uniform3fv(u.MK, [ey[0] * .45, 0, ey[2] * .45 - uz * .2]); gl.bindVertexArray(P.bosh); gl.drawArrays(gl.LINES, 0, 2 * Math.round(2600 * a.yomgir)); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null); onkadr?.(h.t, G, a, ht);
  }
  function kadr(n) { const dt = Math.min(.1, (n - (oxir || n)) / 1000); oxir = n; h.soat += dt; sekin = dt > .045 && dt < .1 ? sekin + 1 : Math.max(0, sekin - 1); if (sekin > 40) sifat = 0; // kuchsiz kompyuterda tiniqlik kamayadi, harakat ravon qoladi
    if (h.yur) { if (h.t >= DAVR) { kut += dt; if (kut > 2.5) { kut = 0; h.t = 0; } } else { kut = 0; h.t = Math.min(DAVR, h.t + dt); } } // GIF kabi o'zi qaytadan boshlanadi
    chiz(); raf = requestAnimationFrame(kadr); }
  const yur = () => { if (!raf && S) { oxir = 0; raf = requestAnimationFrame(kadr); } }, toxta = () => { cancelAnimationFrame(raf); raf = 0; };
  return { boshla, ekin, chiz, yur, toxta, h, DAVR, osish, havo, get S() { return S; }, get tayyor() { return !!gl; }, Yasa, yon, qosh, ara, sil, cheg };
})();
