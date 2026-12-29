// Yengil xarita dvigateli: har qatlam alohida kanvas, shuning uchun shaffoflik darhol o'zgaradi.
"use strict";
const BASES = {
  esri: { nom: "Yo'ldosh surati", url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`, max: 18, by: "Fon: Esri, Maxar, Earthstar Geographics" },
  osm: { nom: "Ko'chalar", url: (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`, max: 19, by: "Fon: © OpenStreetMap mualliflari" },
  tun: { nom: "Qorong'i xarita", url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${y}/${x}`, max: 16, by: "Fon: Esri, HERE, Garmin, OpenStreetMap" },
  topo: { nom: "Rangli xarita (Esri)", url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${y}/${x}`, max: 18, by: "Fon: Esri, HERE, Garmin, FAO, NOAA, USGS" },
  yoq: { nom: "Fonsiz", by: "" },
};

class Pool { // ishchi oqimlar navbati
  yangi() { const w = ishchiOch(); w.busy = 0; w.last = performance.now(); w.onmessage = e => this.done(w, e.data); w.onerror = e => console.error("worker:", e.message); return w; }
  qutqar() { // 4 daqiqa javob bermagan (masalan, xotira yetmay o'chgan) oqimni almashtiradi va ishini qaytadan beradi
    this.ws.forEach((w, i) => {
      if (!w.busy || performance.now() - w.last < 24e4) return; console.warn("ishchi oqim qayta ochildi"); w.terminate(); const y = this.ws[i] = this.yangi(), ish = [...this.wait].filter(([, j]) => j.w === w);
      if (this.init) this.post(y, { msg: this.init, ok() {}, no() {} }); for (const [id, j] of ish) { this.wait.delete(id); j.n = (j.n || 0) + 1; j.n > 3 ? j.no(new Error("hisob oqimi javob bermadi, xotira yetmayotgan bo'lishi mumkin")) : this.post(y, j); }
    });
  }
  yop() { clearInterval(this.vq); this.ws.forEach(w => w.terminate()); for (const j of this.wait.values()) j.no(new Error("bekor")); this.wait.clear(); }
  constructor(n) { this.ws = Array.from({ length: n }, () => this.yangi()); this.vq = setInterval(() => this.qutqar(), 3e4); this.q = []; this.wait = new Map(); this.n = 0; }
  all(msg) { if (msg.op === "geo") this.init = msg; return Promise.all(this.ws.map(w => new Promise((ok, no) => this.post(w, { msg, ok, no })))); }
  run(msg, front) { return new Promise((ok, no) => { const j = { msg, ok, no }; front ? this.q.unshift(j) : this.q.push(j); this.pump(); }); }
  drop(test) { const out = this.q.filter(j => test(j.msg)); this.q = this.q.filter(j => !test(j.msg)); out.forEach(j => j.no(new Error("bekor"))); }
  post(w, j) { const id = ++this.n; if (!w.busy) w.last = performance.now(); w.busy++; j.w = w; this.wait.set(id, j); w.postMessage({ ...j.msg, id }); }
  pump() { while (this.q.length) { const w = this.ws.reduce((a, b) => b.busy < a.busy ? b : a); if (w.busy >= (FON ? 11 : 5)) return; this.post(w, this.q.shift()); } }
  done(w, d) { const j = this.wait.get(d.id); this.wait.delete(d.id); w.busy--; w.last = performance.now(); d.err ? j.no(new Error(d.err)) : j.ok(d.r); this.pump(); }
}

class MapView {
  constructor(el, pool) {
    this.el = el; this.pool = pool; this.pad = .2;
    const m = GEO.fromLonLat(72.35, 40.74); this.v = { x: m[0], y: m[1], s: 256 * 2 ** 9.5 }; this.L = {}; this.base = "esri"; this.scene = null; this.gen = 0;
    this.op = { fon: 1, rang: 0, ndvi: 0, dala: .75, chegara: .9, viloyat: 1, tuman: 1, massiv: 0, mfy: 0, yozuv: 1, boshqa: .8 };
    this.wrap = document.createElement("div"); this.wrap.className = "mapwrap"; el.append(this.wrap);
    this.c = {}; for (const k of ["fon", "rang", "ndvi", "dala", "piksel", "suvq", "chiziq", "tanlov", "ust"]) { const c = document.createElement("canvas"); this.wrap.append(c); this.c[k] = c.getContext("2d", { willReadFrequently: !["fon", "rang", "ndvi", "piksel", "suvq"].includes(k) }); } // minglab chiziqni protsessor videokartadan ancha tez chizadi
    this.imgs = new Map(); this.bmps = new Map(); this.bytes = 0; this.dirty = new Set(); this.cls = null; this.pal = []; this.sel = -1; this.hov = -1;
    this.events(); new ResizeObserver(() => this.resize()).observe(el); this.resize();
  }
  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.dpr = Math.min(devicePixelRatio || 1, 1.5);
    this.W = Math.round(w * (1 + 2 * this.pad)); this.H = Math.round(h * (1 + 2 * this.pad));
    Object.assign(this.wrap.style, { width: this.W + "px", height: this.H + "px", left: (w - this.W) / 2 + "px", top: (h - this.H) / 2 + "px" });
    for (const c of Object.values(this.c)) { c.canvas.width = this.W * this.dpr; c.canvas.height = this.H * this.dpr; }
    if (this.want) { const b = this.want; this.want = null; this.fit(b, 0); }
    this.draw();
  }
  fit([x0, y0, x1, y1], left = this.inset || 0) {
    if (!this.w) { this.want = [x0, y0, x1, y1]; return; }
    const w = Math.max(200, this.w - left), s = Math.min(w / (x1 - x0), this.h / (y1 - y0)) * .86;
    this.v.s = Math.min(s, 256 * 2 ** 17); this.v.x = (x0 + x1) / 2 - left / 2 / this.v.s; this.v.y = (y0 + y1) / 2; this.draw();
  }
  zoom() { return Math.log2(this.v.s / 256); }
  mpp() { return 40075016.7 * Math.cos(40.75 * Math.PI / 180) / this.v.s; }
  toWorld(px, py) { return [this.v.x + (px - this.w / 2) / this.v.s, this.v.y + (py - this.h / 2) / this.v.s]; }
  zoomAt(px, py, k) { const [x, y] = this.toWorld(px, py); this.v.s = Math.max(256 * 2 ** 7.5, Math.min(256 * 2 ** 18.5, this.v.s * k)); this.v.x = x - (px - this.w / 2) / this.v.s; this.v.y = y - (py - this.h / 2) / this.v.s; this.move(); }
  move() { // harakat paytida tayyor rasmni siljitamiz, to'xtaganda qayta chizamiz
    const d = this.drawn, v = this.v;
    if (d) this.wrap.style.transform = `translate(${(d.x - v.x) * v.s}px,${(d.y - v.y) * v.s}px) scale(${v.s / d.s})`;
    const now = performance.now(), far = !d || Math.max(Math.abs(d.x - v.x) * v.s / this.w, Math.abs(d.y - v.y) * v.s / this.h) > this.pad * .9;
    clearTimeout(this.t); if (far && now - (this.last || 0) > 160) this.draw(); else this.t = setTimeout(() => this.draw(), 110);
  }
  draw() {
    clearTimeout(this.t); if (!this.w) return;
    this.last = performance.now(); this.drawn = { ...this.v }; this.wrap.style.transform = ""; this.gen++;
    this.pool.drop(m => m.op === "image" && m.gen !== this.gen); this.asked?.clear(); this.asked = new Set();
    for (const k of Object.keys(this.c)) this.paint(k);
    this.onmove?.();
  }
  later(k) { if (!this.dirty.size) requestAnimationFrame(() => { const d = [...this.dirty]; this.dirty.clear(); d.forEach(x => this.paint(x)); }); this.dirty.add(k); }
  setOp(k, v) { this.op[k] = v; if (k === "dala") { const e = this.c.piksel.canvas.style; e.opacity = v; e.display = v ? "" : "none"; this.later("piksel"); } const own = this.c[k]; if (own) { const was = own.canvas.style.display === "none"; own.canvas.style.opacity = v; own.canvas.style.display = v ? "" : "none"; if (was && v) this.later(k); } else this.later(k === "yozuv" ? "ust" : "chiziq"); }
  paint(k) {
    if (!this.w || !this.drawn) return;
    const c = this.c[k]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (k in this.op && !this.op[k]) return;
    const v = this.drawn; this.ox = v.x - this.W / 2 / v.s; this.oy = v.y - this.H / 2 / v.s; this.ex = this.ox + this.W / v.s; this.ey = this.oy + this.H / v.s;
    this["p_" + k](c, v.s);
  }
  p_fon(c, s) {
    const bn = this.tun || this.base, B = BASES[bn]; if (!B.url) return; // suv holati rejimida rang ajralib turishi uchun fon qorong'i
    const z = Math.max(1, Math.min(B.max, Math.round(this.zoomOf(s)))), n = 2 ** z, q = s / n;
    const X0 = Math.max(0, Math.floor(this.ox * n)), X1 = Math.min(n - 1, Math.floor(this.ex * n)), Y0 = Math.max(0, Math.floor(this.oy * n)), Y1 = Math.min(n - 1, Math.floor(this.ey * n));
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const key = bn + z + "/" + x + "/" + y; let im = this.imgs.get(key);
      const dx = (x / n - this.ox) * s, dy = (y / n - this.oy) * s;
      if (!im) { im = new Image(); im.onload = () => this.later("fon"); im.src = B.url(z, x, y); this.imgs.set(key, im); if (this.imgs.size > 420) this.imgs.delete(this.imgs.keys().next().value); }
      if (im.complete && im.naturalWidth) c.drawImage(im, dx, dy, q + .6, q + .6);
      else { const p = this.imgs.get(bn + (z - 1) + "/" + (x >> 1) + "/" + (y >> 1)); if (p?.complete && p.naturalWidth) c.drawImage(p, (x & 1) * 128, (y & 1) * 128, 128, 128, dx, dy, q + .6, q + .6); }
    }
  }
  zoomOf(s) { return Math.log2(s / 256); }
  p_rang(c, s) { this.cog(c, s, "rang"); }
  p_ndvi(c, s) { this.cog(c, s, "ndvi"); }
  cog(c, s, kind) {
    if (!this.scene) return;
    const mpp = 40075016.7 * Math.cos(40.75 * Math.PI / 180) / s;
    for (const S of this.scene.kadrlar) {
      const url = kind === "ndvi" ? S.red : S.visual;
      if (!S.h) S.h = {};
      if (!S.h[url]) { S.h[url] = "…"; this.pool.run({ op: "head", url }, true).then(h => { S.h[url] = h; this.later(kind); }, e => { S.h[url] = null; this.onerr?.(e); }); }
      const h = S.h[url]; if (typeof h !== "object" || !h) continue;
      let lvl = 0; while (lvl + 1 < h.levels.length && h.levels[lvl + 1].res <= mpp * 1.25) lvl++;
      const L = h.levels[lvl], T = L.t * L.res;
      for (let i = 0; i < L.nx * Math.ceil(L.h / L.t); i++) {
        const E = h.ox + i % L.nx * T, N = h.oy - Math.floor(i / L.nx) * T, a = GEO.merc(E, N), b = GEO.merc(E + T, N), d = GEO.merc(E, N - T), z = GEO.merc(E + T, N - T);
        if (Math.max(b[0], z[0]) < this.ox || Math.min(a[0], d[0]) > this.ex || Math.max(d[1], z[1]) < this.oy || Math.min(a[1], b[1]) > this.ey) continue;
        const key = url + kind + lvl + "/" + i, bm = this.bmps.get(key);
        if (bm === undefined) {
          if (this.asked.has(key)) continue; this.asked.add(key);
          this.pool.run({ op: "image", kind, url, nir: S.nir, lvl, i, offset: S.offset, gen: this.gen }, true).then(r => {
            this.bmps.set(key, r); this.bytes += r ? r.width * r.height * 4 : 0;
            for (const [k, o] of this.bmps) { if (this.bytes < 150e6) break; if (k === key) continue; this.bmps.delete(k); if (o) { this.bytes -= o.width * o.height * 4; o.close(); } }
            this.later(kind);
          }, e => { this.asked.delete(key); if (e.message !== "bekor") this.onerr?.(e); });
          continue;
        }
        if (!bm) continue;
        this.bmps.delete(key); this.bmps.set(key, bm);
        const f = s * this.dpr / L.t; c.setTransform((b[0] - a[0]) * f, (b[1] - a[1]) * f, (d[0] - a[0]) * f, (d[1] - a[1]) * f, (a[0] - this.ox) * s * this.dpr, (a[1] - this.oy) * s * this.dpr);
        c.imageSmoothingEnabled = L.res > mpp * .6 ? false : true; c.drawImage(bm, 0, 0);
      }
    }
  }
  // Dala ichi 10 m li kataklar bilan bo'yaladi: bug'doy, bo'sh haydalma va boshqa ekin o'z joyida ko'rinadi. Uzoqdan har f-katak olinadi.
  // katM: manbalar [{a, n, zona, z, sora}], a = birinchi dalaning raqami. Birga ko'rinishda har viloyat alohida manba. Bo'sh bo'lsa, dala bitta rangda qoladi
  katYangi() { this.katV = (this.katV || 0) + 1; for (const t of this.kat?.values() || []) t.bm?.close(); this.kat = new Map(); this.katBor = false; this.later("piksel"); this.later("dala"); }
  p_piksel(c, s) {
    const L = this.L.dala, M = this.katM; let bor = false; if (!L || !this.cls || !M?.length || this.zoomOf(s) < (this.katMin || 0)) { if (this.katBor) { this.katBor = false; this.later("dala"); } return; } if (!this.kat) this.kat = new Map();
    const N0 = 4700000, E0 = 100000, V = this.katV, mpp = this.mppOf(s), B = L.bb, chiz = (t, R) => {
      const { a, b, d } = t, g = s * this.dpr / 512; c.setTransform((b[0] - a[0]) * g, (b[1] - a[1]) * g, (d[0] - a[0]) * g, (d[1] - a[1]) * g, (a[0] - this.ox) * s * this.dpr, (a[1] - this.oy) * s * this.dpr); c.imageSmoothingEnabled = R < mpp; c.drawImage(t.bm, 0, 0); bor = true; };
    c.save(); if (this.zoomOf(s) >= 13.5) { const l = []; for (let i = 0; i < L.n; i++) if (this.cls[i] !== 255 && this.seen(L, i)) l.push(i); c.beginPath(); for (const i of l) this.path(c, L, i, s); c.clip("evenodd"); } // yaqindan rang kontur chizig'idan chiqmaydi
    M.forEach((m, k) => {
      GEO.zona(m.zona); const z = m.z || 1, R1 = 20 / z; let f = 1; while (f < 32 && 2 * f * R1 <= mpp * 1.15) f *= 2; const R = R1 * f, T = 512 * R, q = [[this.ox, this.oy], [this.ex, this.oy], [this.ox, this.ey], [this.ex, this.ey]].map(p => GEO.utm(...p)), xs = q.map(p => p[0]), ys = q.map(p => p[1]), kor = [];
      for (let ty = Math.floor((N0 - Math.max(...ys)) / T), Y1 = Math.floor((N0 - Math.min(...ys)) / T); ty <= Y1; ty++) for (let tx = Math.floor((Math.min(...xs) - E0) / T), X1 = Math.floor((Math.max(...xs) - E0) / T); tx <= X1; tx++) {
        const key = [k, f, tx, ty].join("/"); let t = this.kat.get(key);
        if (!t) {
          const E = E0 + tx * T, N = N0 - ty * T, a = GEO.merc(E, N), b = GEO.merc(E + T, N), d = GEO.merc(E, N - T), e = GEO.merc(E + T, N - T), x0 = Math.min(a[0], d[0]), x1 = Math.max(b[0], e[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(d[1], e[1]), ids = [];
          for (let i = m.a; i < m.a + m.n; i++) if (this.cls[i] !== 255 && B[4 * i] < x1 && B[4 * i + 2] > x0 && B[4 * i + 1] < y1 && B[4 * i + 3] > y0) ids.push(i - m.a);
          t = { a, b, d, x0, x1, y0, y1, k, f, R, bm: null, tayyor: !ids.length }; if (ids.length) m.sora({ op: "kataklar", ids, kuz: this.kuz, z, tx, ty, f, rang: this.katR }).then(r => { if (V !== this.katV || this.kat.get(key) !== t) return r?.close(); t.bm = r; t.tayyor = true; this.later("piksel"); }, e => { if (this.kat.get(key) === t) this.kat.delete(key); this.onerr?.(e); });
        }
        this.kat.delete(key); this.kat.set(key, t); kor.push(t);
      }
      if (kor.some(t => !t.tayyor)) for (const t of [...this.kat.values()].filter(t => t.k === k && t.f !== f && t.bm && t.x0 < this.ex && t.x1 > this.ox && t.y0 < this.ey && t.y1 > this.oy).sort((a, b) => b.f - a.f)) chiz(t, t.R); // yangi bo'laklar kelguncha boshqa miqyosdagisi turadi
      for (const t of kor) if (t.bm) chiz(t, R);
    });
    c.restore(); if (bor !== this.katBor) { this.katBor = bor; this.later("dala"); }
    for (const [k, t] of this.kat) { if (this.kat.size <= 110) break; t.bm?.close(); this.kat.delete(k); }
  }
  mppOf(s) { return 40075016.7 * Math.cos(40.75 * Math.PI / 180) / s; }
  path(c, L, i, s) { // 0.7 pikseldan yaqin nuqtalar tashlab ketiladi
    const q = s / 2 ** 32, ox = this.ox * s, oy = this.oy * s, xy = L.xy;
    for (let r = L.fr[i]; r < L.fr[i + 1]; r++) {
      let k = L.rs[r] * 2, e = L.rs[r + 1] * 2, lx = xy[k] * q - ox, ly = xy[k + 1] * q - oy; c.moveTo(lx, ly);
      for (k += 2; k < e - 2; k += 2) { const x = xy[k] * q - ox, y = xy[k + 1] * q - oy; if (Math.abs(x - lx) + Math.abs(y - ly) < .7) continue; c.lineTo(x, y); lx = x; ly = y; }
      c.closePath();
    }
  }
  bolib(c, L, l, s, chiz) { for (let k = 0; k < l.length; k += 24) { c.beginPath(); for (let j = k; j < Math.min(l.length, k + 24); j++) this.path(c, L, l[j], s); chiz(); } } // minglab dala bitta shaklda juda sekin chiziladi
  seen(L, i) { const b = L.bb; return b[4 * i] < this.ex && b[4 * i + 2] > this.ox && b[4 * i + 1] < this.ey && b[4 * i + 3] > this.oy; }
  p_dala(c, s) {
    const L = this.L.dala; if (!L || !this.cls || this.katBor) return; // kataklar chizilgan bo'lsa, ustidan bitta rang berilmaydi
    const by = this.pal.map(() => []); for (let i = 0; i < L.n; i++) { const k = this.cls[i]; if (k !== 255 && this.pal[k] && this.seen(L, i)) by[k].push(i); }
    by.forEach((l, k) => { if (!l.length) return; c.fillStyle = this.pal[k]; this.bolib(c, L, l, s, () => c.fill("evenodd")); });
  }
  p_chiziq(c, s) {
    const z = this.zoomOf(s), D = this.L.dala;
    if (D && this.cls && this.op.chegara && z > 11.3) {
      const l = []; for (let i = 0; i < D.n; i++) if (this.cls[i] !== 255 && this.seen(D, i)) l.push(i);
      c.globalAlpha = this.op.chegara * Math.min(1, (z - 11) / 2); c.strokeStyle = "#fff"; c.lineWidth = z > 15 ? 1.4 : .7; this.bolib(c, D, l, s, () => c.stroke());
    }
    const B = this.L.boshqa; if (B && this.op.boshqa && z > 11.3) { // haydalma bo'lmagan yerlar: hisobga kirmaydi, faqat ko'rinadi
      const l = []; for (let i = 0; i < B.n; i++) if (this.boshKor(i) && this.seen(B, i)) l.push(i);
      this.bolib(c, B, l, s, () => { c.globalAlpha = this.op.boshqa * .22; c.fillStyle = "#b9c4cf"; c.fill("evenodd"); c.globalAlpha = this.op.boshqa * Math.min(1, (z - 11) / 2); c.strokeStyle = "#cfd8e2"; c.lineWidth = z > 15 ? 1.3 : .7; c.setLineDash(z > 14 ? [5, 3] : []); c.stroke(); }); c.setLineDash([]);
    }
    for (const [k, col, w] of [["mfy", "#7fd6ff", 1], ["massiv", "#ffd27a", 1.3], ["tuman", "#ffffff", 1.8], ["viloyat", "#f0b93a", 2.6]]) {
      const L = this.L[k]; if (!L || !this.op[k]) continue;
      c.beginPath(); for (let i = 0; i < L.n; i++) if (this.seen(L, i)) this.path(c, L, i, s);
      c.lineJoin = "round"; c.globalAlpha = this.op[k] * .55; c.strokeStyle = "#06120e"; c.lineWidth = w + 2; c.stroke(); c.globalAlpha = this.op[k]; c.strokeStyle = col; c.lineWidth = w; c.stroke();
    }
    c.globalAlpha = 1;
  }
  p_tanlov(c, s) { // sichqoncha ostidagi va tanlangan dala: alohida qatlam, yozuvlar qayta chizilmaydi
    const D = this.L.dala, y = this.yon;
    if (y?.a) { c.beginPath(); for (const i of y.i) this.path(c, y.L, i, s); c.lineJoin = "round"; c.strokeStyle = "#ff3b30"; c.globalAlpha = y.a * .35; c.lineWidth = 11; c.stroke(); c.globalAlpha = y.a * .95; c.lineWidth = 3.6; c.stroke(); c.globalAlpha = 1; }
    for (const [i, col, w] of [[this.hov, "#ffffff", 2], [this.sel, "#ffcf4d", 3.5]]) if (D && i >= 0) { c.beginPath(); this.path(c, D, i, s); c.lineJoin = "round"; c.strokeStyle = "#06120e"; c.lineWidth = w + 2.5; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  }
  yondir(L, nom, bb, ids) { // tanlangan tuman, massiv yoki MFY chegarasi ikki marta qizil yonib o'chadi. bb: shu joydagi dalalar to'rtburchagi, bir xil nomli massivlar shundan ajratiladi. ids: chegarasi bazada bo'lmasa, shu dalalarning o'zi yonadi
    const k = n => sodda(n).replace(/q/g, "k"), B = L?.bb, ich = i => (Math.min(B[4 * i + 2], bb[2]) - Math.max(B[4 * i], bb[0])) * (Math.min(B[4 * i + 3], bb[3]) - Math.max(B[4 * i + 1], bb[1])) / ((B[4 * i + 2] - B[4 * i]) * (B[4 * i + 3] - B[4 * i + 1])), i = []; if (L) L.nom.forEach((n, j) => { if (n && k(n) === k(nom) && (!bb || Math.min(B[4 * j + 2], bb[2]) > Math.max(B[4 * j], bb[0]) && Math.min(B[4 * j + 3], bb[3]) > Math.max(B[4 * j + 1], bb[1]) && ich(j) > .3)) i.push(j); }); if (!i.length && ids?.length) { L = this.L.dala; i.push(...ids); } if (!i.length) return; const y = this.yon = { L, i, a: 0 }, t0 = performance.now();
    const qadam = t => { if (this.yon !== y) return; const u = (t - t0) / 1900; if (u >= 1) this.yon = null; else y.a = Math.sin(2 * Math.PI * Math.max(0, u)) ** 2; this.paint("tanlov"); if (this.yon) requestAnimationFrame(qadam); }; requestAnimationFrame(qadam);
  }
  p_ust(c, s) {
    const D = this.L.dala; if (!this.op.yozuv) return;
    const z = this.zoomOf(s), used = []; c.globalAlpha = this.op.yozuv; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const put = (t, x, y, font, col, h) => {
      c.font = font; const w = c.measureText(t).width / 2 + 4; if (used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < u[3] + h)) return;
      used.push([x, y, w, h]); c.strokeStyle = "rgba(6,18,14,.85)"; c.lineWidth = 3.5; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y);
    };
    const names = (L, font, col, h) => { if (L) for (let i = 0; i < L.n; i++) { const p = this.center(L, i); if (p[0] > this.ox && p[0] < this.ex && p[1] > this.oy && p[1] < this.ey) put(L.nom[i], (p[0] - this.ox) * s, (p[1] - this.oy) * s, font, col, h); } };
    if (z < 12.5) names(this.L.tuman, "600 14px Bahnschrift, 'Segoe UI', sans-serif", "#fff", 10);
    if (z >= 11.6 && z < 15) names(this.L.massiv, "600 12.5px 'Segoe UI', sans-serif", "#ffdf9c", 9);
    if (z >= 14.4 && D && this.cls) for (let i = 0; i < D.n; i++) if (this.cls[i] !== 255 && this.seen(D, i) && (D.bb[4 * i + 2] - D.bb[4 * i]) * s > 34) { const p = this.center(D, i); put(D.nom[i], (p[0] - this.ox) * s, (p[1] - this.oy) * s, "600 12px 'Segoe UI', sans-serif", "#fff", 8); }
    const B = this.L.boshqa; if (z >= 14.4 && B && this.op.boshqa) for (let i = 0; i < B.n; i++) if (this.boshKor(i) && this.seen(B, i) && (B.bb[4 * i + 2] - B.bb[4 * i]) * s > 34) { const p = this.center(B, i); put(B.nom[i], (p[0] - this.ox) * s, (p[1] - this.oy) * s, "500 11px 'Segoe UI', sans-serif", "#d5dde6", 8); }
    c.globalAlpha = 1;
  }
  boshKor(i) { const f = this.boshF, M = this.L.boshqa.meta; return !f || (f[0] < 0 || M.tuman[i] === f[0]) && (f[1] < 0 || M.massiv[i] === f[1]) && !f[2]; }
  center(L, i) { // eng katta halqaning eng keng joyi: yozuv dala ichida turadi
    if (!L.ctr) L.ctr = new Float64Array(2 * L.n); if (L.ctr[2 * i]) return [L.ctr[2 * i], L.ctr[2 * i + 1]];
    let br = L.fr[i], ba = -1; for (let r = L.fr[i]; r < L.fr[i + 1]; r++) { let a = 0; for (let k = L.rs[r]; k < L.rs[r + 1] - 1; k++) a += (L.xy[2 * k] - L.xy[2 * L.rs[r]]) * (L.xy[2 * k + 3] - L.xy[2 * L.rs[r] + 1]) - (L.xy[2 * k + 2] - L.xy[2 * L.rs[r]]) * (L.xy[2 * k + 1] - L.xy[2 * L.rs[r] + 1]); if (Math.abs(a) > ba) { ba = Math.abs(a); br = r; } }
    let y0 = 2 ** 32, y1 = 0; for (let k = L.rs[br]; k < L.rs[br + 1]; k++) { y0 = Math.min(y0, L.xy[2 * k + 1]); y1 = Math.max(y1, L.xy[2 * k + 1]); }
    let best = [0, L.xy[2 * L.rs[br]], y0]; for (const t of [.5, .4, .6]) { const y = y0 + (y1 - y0) * t, xs = []; for (let k = L.rs[br]; k < L.rs[br + 1] - 1; k++) { const a = L.xy[2 * k + 1], b = L.xy[2 * k + 3]; if ((a > y) !== (b > y)) xs.push(L.xy[2 * k] + (y - a) * (L.xy[2 * k + 2] - L.xy[2 * k]) / (b - a)); } xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > best[0] * 1.1) best = [xs[k + 1] - xs[k], (xs[k] + xs[k + 1]) / 2, y]; }
    L.ctr[2 * i] = best[1] / 2 ** 32; L.ctr[2 * i + 1] = best[2] / 2 ** 32; return [L.ctr[2 * i], L.ctr[2 * i + 1]];
  }
  hit(L, x, y) {
    const X = x * 2 ** 32, Y = y * 2 ** 32;
    for (let i = 0; i < L.n; i++) {
      if (x < L.bb[4 * i] || x > L.bb[4 * i + 2] || y < L.bb[4 * i + 1] || y > L.bb[4 * i + 3] || (L === this.L.dala && this.cls?.[i] === 255) || (L === this.L.boshqa && !this.boshKor(i))) continue;
      let o = false; for (let r = L.fr[i]; r < L.fr[i + 1]; r++) for (let k = L.rs[r]; k < L.rs[r + 1] - 1; k++) { const ay = L.xy[2 * k + 1], by = L.xy[2 * k + 3]; if ((ay > Y) !== (by > Y) && X < L.xy[2 * k] + (Y - ay) * (L.xy[2 * k + 2] - L.xy[2 * k]) / (by - ay)) o = !o; }
      if (o) return i;
    }
    return -1;
  }
  select(i, go) { this.sel = i; if (go && i >= 0) { const b = this.L.dala.bb.subarray(4 * i, 4 * i + 4), m = Math.max(b[2] - b[0], b[3] - b[1]) * 1.6; this.fit([(b[0] + b[2]) / 2 - m, (b[1] + b[3]) / 2 - m, (b[0] + b[2]) / 2 + m, (b[1] + b[3]) / 2 + m]); } else this.later("tanlov"); }
  events() {
    const el = this.el, P = new Map(); let moved = 0, pinch = 0;
    const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener("wheel", e => { e.preventDefault(); this.zoomAt(...at(e), 2 ** (-Math.max(-300, Math.min(300, e.deltaMode ? e.deltaY * 30 : e.deltaY)) / 260)); }, { passive: false });
    el.addEventListener("pointerdown", e => { if (e.button) return; el.setPointerCapture(e.pointerId); P.set(e.pointerId, at(e)); if (P.size === 1) moved = 0; this.qalam?.(P.size === 1 ? "bosh" : "bekor", at(e)); el.classList.add("drag"); });
    el.addEventListener("pointermove", e => {
      const p = at(e), o = P.get(e.pointerId);
      if (!o) { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; const D = this.L.dala, i = D && this.zoom() > 11.5 ? this.hit(D, ...this.toWorld(...p)) : -1; if (i !== this.hov) { this.hov = i; this.later("tanlov"); } this.onhover?.(i, p); }); return; }
      if (P.size === 2) { const a = [...P.values()], d0 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); P.set(e.pointerId, p); const b = [...P.values()], d1 = Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1]); pinch = 1; this.zoomAt((b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, d1 / Math.max(1, d0)); return; }
      if (this.qalam && !pinch) { P.set(e.pointerId, p); return this.qalam("yur", p); } // chizish rejimi: bitta barmoq xaritani surmaydi
      moved += Math.abs(p[0] - o[0]) + Math.abs(p[1] - o[1]); P.set(e.pointerId, p); this.v.x -= (p[0] - o[0]) / this.v.s; this.v.y -= (p[1] - o[1]) / this.v.s; this.move();
    });
    const up = e => { if (!P.delete(e.pointerId)) return; if (!P.size) { el.classList.remove("drag"); if (this.qalam) this.qalam(e.type === "pointerup" && !pinch ? "tugat" : "bekor", at(e)); else if (e.type === "pointerup" && moved < 5 && !pinch && this.L.dala) { const q = this.toWorld(...at(e)), i = this.hit(this.L.dala, ...q); this.onpick?.(i); if (i < 0 && this.L.boshqa && this.op.boshqa && this.zoom() > 11.3) { const j = this.hit(this.L.boshqa, ...q); if (j >= 0) this.onboshqa?.(j); } } pinch = 0; } };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", () => { this.hov = -1; this.later("tanlov"); this.onhover?.(-1); });
    el.addEventListener("keydown", e => { const k = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -90], ArrowDown: [0, 90] }[e.key]; if (k) { e.preventDefault(); this.v.x += k[0] / this.v.s; this.v.y += k[1] / this.v.s; this.move(); } else if (e.key === "+" || e.key === "=") this.zoomAt(this.w / 2, this.h / 2, 1.6); else if (e.key === "-") this.zoomAt(this.w / 2, this.h / 2, 1 / 1.6); });
  }
}
