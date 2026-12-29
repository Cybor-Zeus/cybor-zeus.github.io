// Koordinatalar: Web Mercator (0..1) <-> WGS84 <-> UTM 43N. Asosiy oyna va ishchi oqimlar birga ishlatadi.
"use strict";
const GEO = (() => {
  const a = 6378137, f = 1 / 298.257223563, n = f / (2 - f), k0 = 0.9996; let L0 = 75 * Math.PI / 180; // boshida 43-zona (Andijon), boshqa viloyatda zona() almashtiradi
  const A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64), e = Math.sqrt(f * (2 - f));
  const al = [n / 2 - 2 / 3 * n * n + 5 / 16 * n ** 3, 13 / 48 * n * n - 3 / 5 * n ** 3, 61 / 240 * n ** 3];
  const be = [n / 2 - 2 / 3 * n * n + 37 / 96 * n ** 3, n * n / 48 + n ** 3 / 15, 17 / 480 * n ** 3];
  const de = [2 * n - 2 / 3 * n * n - 2 * n ** 3, 7 / 3 * n * n - 8 / 5 * n ** 3, 56 / 15 * n ** 3];
  function utm(mx, my) { // mercator -> [E, N]
    const lon = (mx - .5) * 2 * Math.PI, lat = Math.atan(Math.sinh((.5 - my) * 2 * Math.PI));
    const s = Math.sin(lat), t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)), d = lon - L0;
    const xi = Math.atan2(t, Math.cos(d)), eta = Math.atanh(Math.sin(d) / Math.sqrt(1 + t * t));
    let E = eta, N = xi;
    for (let j = 0; j < 3; j++) { const q = 2 * (j + 1); E += al[j] * Math.cos(q * xi) * Math.sinh(q * eta); N += al[j] * Math.sin(q * xi) * Math.cosh(q * eta); }
    return [500000 + k0 * A * E, k0 * A * N];
  }
  function merc(E, N) { // [E, N] -> mercator
    const x = N / (k0 * A), y = (E - 500000) / (k0 * A);
    let xi = x, eta = y;
    for (let j = 0; j < 3; j++) { const q = 2 * (j + 1); xi -= be[j] * Math.sin(q * x) * Math.cosh(q * y); eta -= be[j] * Math.cos(q * x) * Math.sinh(q * y); }
    const chi = Math.asin(Math.sin(xi) / Math.cosh(eta));
    let lat = chi; for (let j = 0; j < 3; j++) lat += de[j] * Math.sin(2 * (j + 1) * chi);
    const lon = L0 + Math.atan2(Math.sinh(eta), Math.cos(xi)), s = Math.sin(lat);
    return [lon / (2 * Math.PI) + .5, .5 - Math.atanh(s) / (2 * Math.PI)];
  }
  const lonlat = (mx, my) => [(mx - .5) * 360, Math.atan(Math.sinh((.5 - my) * 2 * Math.PI)) * 180 / Math.PI];
  const fromLonLat = (lon, lat) => [lon / 360 + .5, .5 - Math.atanh(Math.sin(lat * Math.PI / 180)) / (2 * Math.PI)];
  function layer(buf, m) { // tayyorla.py yozgan ikkilik qatlam
    const L = { n: m.n, fr: new Uint32Array(buf, 0, m.n + 1), rs: new Uint32Array(buf, 4 * (m.n + 1), m.rings + 1), xy: new Uint32Array(buf, 4 * (m.n + m.rings + 2), 2 * m.verts), meta: m };
    const bb = L.bb = new Float64Array(4 * m.n);
    for (let i = 0; i < m.n; i++) {
      let x0 = 2 ** 32, y0 = x0, x1 = 0, y1 = 0;
      for (let k = L.rs[L.fr[i]] * 2, z = L.rs[L.fr[i + 1]] * 2; k < z; k += 2) { const x = L.xy[k], y = L.xy[k + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      bb[4 * i] = x0 / 2 ** 32; bb[4 * i + 1] = y0 / 2 ** 32; bb[4 * i + 2] = x1 / 2 ** 32; bb[4 * i + 3] = y1 / 2 ** 32;
    }
    return L;
  }
  const zona = z => { L0 = (6 * z - 183) * Math.PI / 180; };
  return { utm, merc, lonlat, fromLonLat, layer, zona };
})();
