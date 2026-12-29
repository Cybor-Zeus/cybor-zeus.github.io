// Telefon ilovasida yozuvlar kompyuterga ilova orqali yuboriladi (o'qish so'rovlarini ilovaning o'zi ushlaydi).
"use strict";
if (window.Ilova || window.OCHIQ) {
  const asl = window.fetch.bind(window);
  window.fetch = async (u, o = {}) => {
    if ((o.method || "GET") === "GET" || new URL(u, location.href).origin !== location.origin) return asl(u, o);
    const yol = new URL(u, location.href).pathname; if (yol === "/api/xlsx") return new Response(xlsxYoz(JSON.parse(o.body)), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } });
    if (!window.Ilova) { // ochiq saytda server yo'q: izoh shu brauzerda qoladi
      if (yol === "/api/izoh") { const { kod, rec } = JSON.parse(o.body), l = JSON.parse(localStorage.getItem("agro-izoh") || "{}"); l[kod] = rec ?? null; localStorage.setItem("agro-izoh", JSON.stringify(l)); return new Response(null, { status: 204 }); }
      return new Response("Buni faqat kompyuterdagi dasturda qilish mumkin.", { status: 503 });
    }
    const b = new Uint8Array(await new Response(o.body ?? "").arrayBuffer()); let s = ""; for (let k = 0; k < b.length; k += 32768) s += String.fromCharCode(...b.subarray(k, k + 32768));
    const [kod, tur, x] = Ilova.yubor(yol, btoa(s)).split("\n");
    return new Response(+kod === 204 ? null : Uint8Array.from(atob(x), c => c.charCodeAt(0)), { status: +kod, headers: { "Content-Type": tur } });
  };
}
// Yangilanish orqa fonda telefonga tushgan, lekin ochiq sahifa hali eski bo'lsa: rost. Sahifa shunda qayta ochiladi
const ilovaVaqt = () => { try { return JSON.parse(Ilova.holat()); } catch { return {}; } }, ilovaV0 = window.Ilova ? ilovaVaqt().vaqt : 0, sahifaEski = () => { if (!window.Ilova) return false; const h = ilovaVaqt(); return !h.ulangan && !!h.vaqt && h.vaqt !== (h.sahifa || ilovaV0); };
// Tepadan pastga tortib yangilash. Xarita, 3D oyna va surgichlarda ishlamaydi; ro'yxat eng tepasida turgan bo'lsagina boshlanadi
if (window.Ilova || window.OCHIQ || !["localhost", "127.0.0.1"].includes(location.hostname)) {
  const CHEK = 80; let y0 = null, x0 = 0, d = 0, band = false, el = null;
  const chiz = (m, ayl) => { if (!el) { el = document.createElement("div"); el.id = "tort"; el.setAttribute("role", "status"); el.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-label="Yangilash"><path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v4.5h-4.5"/></svg>`; document.body.append(el); } el.className = ayl ? "ayl" : m >= CHEK ? "tayyor" : ""; el.style.transform = `translate(-50%,${Math.min(m, 110) - 60}px)`; el.style.opacity = Math.min(1, m / 50); el.firstChild.style.transform = ayl ? "" : `rotate(${m * 3}deg)`; };
  const yop = () => { band = false; d = 0; if (el) { el.className = "qayt"; el.style.transform = "translate(-50%,-60px)"; el.style.opacity = 0; } };
  const tepada = t => { if (!(t instanceof Element) || t.closest("#map,#e3C,input,select,textarea,iframe,dialog")) return false; for (; t && t !== document.body; t = t.parentElement) if (t.scrollTop > 0) return false; return true; };
  document.addEventListener("touchstart", e => { y0 = !band && e.touches.length === 1 && tepada(e.target) ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; d = 0; }, { passive: true });
  document.addEventListener("touchmove", e => { if (y0 === null) return; if (e.touches.length > 1) { y0 = null; return yop(); } const dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0); if (!d && (dy < 0 || dx > 10 && dx > dy)) { y0 = null; return; } if (dy > 10) { if (e.cancelable) e.preventDefault(); d = (dy - 10) * .55; chiz(d); } else if (d) { d = .01; chiz(0); } }, { passive: false });
  document.addEventListener("touchend", () => { if (y0 === null) return; y0 = null; if (d < CHEK) return yop(); band = true; chiz(CHEK, true); if (window.Ilova?.yangila) Ilova.yangila(); else location.reload(); });
  document.addEventListener("touchcancel", () => { if (y0 !== null) { y0 = null; yop(); } });
  window.tortNatija = async (h, sabab) => { // ilova yangilab bo'lgach chaqiradi
    if (h === "yangi" || sahifaEski()) { toast("Yangi ma'lumot keldi"); return setTimeout(() => location.reload(), 700); }
    if (h === "komp" && await window.tekYangi?.()) return;
    yop(); let v = ""; try { v = new Date(JSON.parse(Ilova.holat()).vaqt).toLocaleString("ru-RU").slice(0, 17); } catch { }
    toast(h === "aloqa" ? `Yangilanish kelmadi: ${sabab || "internet yo'q yoki sayt javob bermadi"}. O'zi yana urinadi. Telefondagi ma'lumot: ${v}` : h === "saytsiz" ? `Yangilanish sayti hali ulanmagan. Telefondagi ma'lumot: ${v}` : `Eng yangi ma'lumot turibdi: ${v}`);
  };
}
// WebView ishchi oqimning (Worker) so'rovlarini ilovaga ko'rsatmaydi, ular internetga chiqib yo'qoladi. Shuning uchun oqim kodi sahifadan beriladi, ma'lumotni ham oqimga sahifaning o'zi uzatadi
let ishchiYol = "worker.js";
async function ishchiTayyor() {
  const [g, w] = await Promise.all(["geo.js", "worker.js"].map(async f => { const r = await fetch(f); if (!r.ok) throw new Error(f + " ochilmadi"); return r.text(); }));
  const bosh = `"use strict"; { const asl = self.fetch.bind(self), K = new Map(); let n = 0;
    self.fetch = (u, o) => typeof u === "string" && u[0] === "/" ? new Promise((ok, no) => { K.set(++n, [ok, no]); postMessage({ sorov: n, u }); }) : asl(u, o);
    addEventListener("message", e => { const d = e.data; if (!d.javob) return; e.stopImmediatePropagation(); const [ok, no] = K.get(d.javob); K.delete(d.javob); d.xato ? no(new Error(d.xato)) : ok(new Response(d.b, { status: d.kod })); }); }\n`;
  ishchiYol = URL.createObjectURL(new Blob([bosh, g, "\n", w.replace('importScripts("geo.js");', "")], { type: "text/javascript" }));
}
function ishchiOch() {
  const w = new Worker(ishchiYol);
  w.addEventListener("message", async e => { const d = e.data; if (!d.sorov) return; e.stopImmediatePropagation(); try { const r = await fetch(d.u, { headers: { "X-Agro": "sayt" } }), b = await r.arrayBuffer(); w.postMessage({ javob: d.sorov, kod: r.status, b }, [b]); } catch (x) { w.postMessage({ javob: d.sorov, xato: x.message }); } });
  return w;
}
function xlsxYoz(V) { // server.py dagi xlsx() ning telefon uchun nusxasi: Excel kompyutersiz tayyorlanadi
  const X = { "": 0, 2: 2, 6: 4, "%": 5, 0: 3 }, m = s => String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const harf = k => { let h = ""; for (; k >= 0; k = Math.floor(k / 26) - 1) h = String.fromCharCode(65 + k % 26) + h; return h; };
  const katak = (r, k, v, s) => { const o = `<c r="${harf(k)}${r}"`; if (v == null || v === "") return ""; if (typeof v === "object") { const u = String(v.u), t = String(v.t); if (!u.startsWith("https://") || u.length > 250 || (u + t).includes('"')) throw new Error("havola noto'g'ri"); return `${o} s="6" t="str"><f>HYPERLINK("${m(u)}","${m(t)}")</f><v>${m(t)}</v></c>`; } return typeof v === "number" ? `${o} s="${s}"><v>${v}</v></c>` : `${o} s="${s === 1 || s === 7 ? s : 0}" t="inlineStr"><is><t xml:space="preserve">${m(v)}</t></is></c>`; };
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", P = "http://schemas.openxmlformats.org/package/2006/", M = `xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"`, T = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const F = [["[Content_Types].xml", `<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${V.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/_rels/workbook.xml.rels", `<Relationships xmlns="${P}relationships">${V.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${V.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/workbook.xml", `<workbook ${M}><sheets>${V.map((v, i) => `<sheet name="${m(v.nom.replace(/[\][:*?/\\]/g, " ").slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/styles.xml", `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.000000"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F5C46"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="4" applyNumberFormat="1"/><xf numFmtId="3" applyNumberFormat="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="9" applyNumberFormat="1"/><xf fontId="2" applyFont="1"/><xf numFmtId="4" fontId="3" fillId="3" applyNumberFormat="1" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`]];
  V.forEach((v, i) => { const U = v.ustun, e = v.qator.length + 1, q = (r, l, f, h = "") => `<row r="${r}"${h}>${l.map((x, k) => katak(r, k, x, f(k))).join("")}</row>`; F.push([`xl/worksheets/sheet${i + 1}.xml`, `<worksheet ${M}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${U.map((u, k) => `<col min="${k + 1}" max="${k + 1}" width="${+u[1]}" customWidth="1"/>`).join("")}</cols><sheetData>${q(1, U.map(u => u[0]), () => 1, ' ht="32" customHeight="1"')}${v.qator.map((r, k) => q(k + 2, r, c => X[U[c][2]])).join("")}${v.jami?.length ? q(e + 1, v.jami, () => 7) : ""}</sheetData>${e > 1 ? `<autoFilter ref="A1:${harf(U.length - 1)}${e}"/>` : ""}</worksheet>`]); });
  const J = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; }), crc = b => { let c = -1; for (const x of b) c = J[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; }, E = new TextEncoder(), out = [], md = []; let o = 0;
  for (const [n, t] of F) { const N = E.encode(n), b = E.encode(H + t), h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 2048, true); h.setUint16(12, 0x5c21, true); h.setUint32(14, crc(b), true); h.setUint32(18, b.length, true); h.setUint32(22, b.length, true); h.setUint16(26, N.length, true);
    const c = new Uint8Array(46); c.set([0x50, 0x4b, 1, 2, 20, 0]); c.set(new Uint8Array(h.buffer, 4, 26), 6); new DataView(c.buffer).setUint32(42, o, true); out.push(h.buffer, N, b); md.push(c, N); o += 30 + N.length + b.length; }
  const s = md.reduce((a, x) => a + x.length, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, F.length, true); z.setUint16(10, F.length, true); z.setUint32(12, s, true); z.setUint32(16, o, true); return new Blob([...out, ...md, z.buffer]);
}