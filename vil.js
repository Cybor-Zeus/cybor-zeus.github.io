// Telefon ilovasi va ochiq sayt: tepadagi viloyat tanlovi. Andijon ilovaning ichida turadi, boshqa viloyatlar ochiq saytdan
// (vil/<viloyat>/, ilova/ichki.py yozadi) olinadi va telefonda saqlanadi: ilova ularni orqa fonda oldindan tayyorlaydi, saqlangan nusxa darrov ochiladi, yangisi keyin almashadi. Kompyuterdagi dasturda bu fayl hech narsa qilmaydi.
"use strict";
const VILN = { andijon: "Andijon", fargona: "Farg'ona", namangan: "Namangan" };
const VILB = window.Ilova ? JSON.parse(Ilova.holat()).sayt || "" : window.OCHIQ ? "." : "";
if (VILB) {
  const q0 = new URLSearchParams(location.search); let v = q0.get("v");
  if (!v) { try { v = localStorage.getItem("agro-vil"); } catch { } if (v && v !== "andijon" && Object.keys(VILN).includes(v)) { q0.set("v", v); history.replaceState(null, "", `${location.pathname}?${q0}${location.hash}`); } } // oxirgi tanlangan viloyat eslab qolinadi
  const sn = v && Object.keys(VILN).includes(v) ? v : "andijon", d = document.createElement("label");
  d.id = "vil"; d.innerHTML = `Viloyat<select aria-label="Viloyat">${Object.entries(VILN).map(([k, n]) => `<option value="${k}"${k === sn ? " selected" : ""}>${n.replace("'", "&#39;")}</option>`).join("")}</select>`;
  document.querySelector("#nav .logo").after(d);
  d.firstElementChild.onchange = e => { const q = new URLSearchParams(location.search), b = location.hash.slice(1); q.set("v", e.target.value); location.href = `${location.pathname}?${q}#${!b || b === "bosh" ? "xarita" : b}`; }; // shu bo'limda qolinadi
  const esla = () => { try { localStorage.setItem("agro-vil", sn); } catch { } };
  if (sn !== "andijon") { window.VIL = vilOch(sn); VIL.tayyor.then(esla, () => { }); } else esla();
  if (window.Ilova && !navigator.connection?.saveData) setTimeout(async () => { for (const h of Object.keys(VILN)) if (h !== "andijon" && h !== sn) try { await vilOmbor(h).oldindan(); } catch (e) { console.warn(h, e.message); } }, 12000); // boshqa viloyatlar tanlanguncha tayyor tursin
}
function vilOmbor(h) { // bitta viloyatning fayllari: internetdan oladi, yig'indisini tekshiradi, telefonda saqlaydi
  const asl = vilOmbor.asl ??= window.fetch.bind(window), U = new URL(`${VILB}/vil/${h}/`, location.href).href, RU = U + "royxat.json", xotira = new Map(), yolda = new Map(), kesh = caches.open("vil-" + h).catch(() => null); // kesh ochilmasa ham ishlaydi
  const url = (R, n) => `${U}${n}.gz?x=${R.fayl[n][0]}`, bor = async (R, n) => { const k = url(R, n), K = await kesh; return xotira.get(k) || (await K?.match(k))?.blob() || null; };
  const zarur = R => { const t = Object.keys(R.fayl).filter(n => /^tayyor-\d/.test(n)).sort().at(-1); return Object.keys(R.fayl).filter(n => n === t || !/^(xlorofill|namlik|boshqa|ndvi-\d|tayyor-\d)/.test(n)); }; // birinchi ekran uchun kerakli fayllar
  async function yukla(R, n, keldi) {
    for (let k = 0; ; k++) try {
      const r = await asl(url(R, n)); if (!r.ok) throw new Error(n + " ochilmadi"); const l = [], o = r.body.getReader(); let j = 0;
      for (let q; !(q = await o.read()).done;) { l.push(q.value); j += q.value.length; keldi?.(n, j); }
      const b = new Blob(l); if (j !== R.fayl[n][1]) throw new Error(n + " chala keldi");
      if (crypto.subtle && ![...new Uint8Array(await crypto.subtle.digest("SHA-256", await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, "0")).join("").startsWith(R.fayl[n][0])) throw new Error(n + " saytda yangilangan");
      try { const K = await kesh; if (!K) throw 0; await K.put(url(R, n), new Response(b)); } catch { xotira.set(url(R, n), b); } return b; // telefonda joy yetmasa, shu safarga xotirada turadi
    } catch (e) { if (k === 2) throw e; await new Promise(r => setTimeout(r, 1500 * (k + 1))); }
  }
  const ol = async (R, n, keldi) => { const b = await bor(R, n); if (b) return b; const k = url(R, n); if (!yolda.has(k)) yolda.set(k, yukla(R, n, keldi).finally(() => yolda.delete(k))); return yolda.get(k); };
  const hammasi = async (R, l, son, keldi) => { const q = [...l]; await Promise.all(Array.from({ length: son }, async () => { while (q.length) await ol(R, q.shift(), keldi); })); };
  const saqlangan = async () => { try { return await (await (await kesh)?.match(RU))?.json() || null; } catch { return null; } };
  const saytdagi = async () => { try { const r = await asl(RU, { cache: "no-store", signal: AbortSignal.timeout?.(25000) }); return r.ok ? await r.json() : null; } catch { return null; } };
  const belgila = async R => { try { const K = await kesh; await K.put(RU, new Response(JSON.stringify(R))); const l = new Set([RU, ...Object.keys(R.fayl).map(n => url(R, n))]); for (const q of await K.keys()) if (!l.has(q.url)) await K.delete(q); return true; } catch { return false; } };
  const bir = (a, b) => JSON.stringify(a?.fayl) === JSON.stringify(b?.fayl), butun = async R => { for (const n of zarur(R)) if (!await bor(R, n)) return false; return true; };
  const oldindan = async () => { if (!await kesh) return; const y = await saytdagi(); if (!y || bir(y, await saqlangan())) return; await hammasi(y, zarur(y), 1); if (!xotira.size) await belgila(y); };
  return { asl, zarur, ol, hammasi, saqlangan, saytdagi, belgila, bir, butun, oldindan };
}
function vilOch(h) {
  const O = vilOmbor(h), { asl } = O, ochiq = new Map(); let R = null, t = 0;
  const yozuv = s => { const e = document.querySelector("#yukX"); if (e) e.textContent = s; };
  const tayyor = (async () => {
    const e = await O.saqlangan(); if (e && await O.butun(e)) { R = e; return; } // telefonda bor: internet kutilmaydi
    yozuv(`${VILN[h]} ochilmoqda…`); const y = await O.saytdagi(); if (!y) throw new Error(`${VILN[h]} birinchi marta ochilishi uchun internet kerak. Internetni yoqing va shu yozuvni bosing.`);
    const z = O.zarur(y), jami = z.reduce((s, n) => s + y.fayl[n][1], 0), k = {}; for (const n of z) k[n] = 0;
    try { await O.hammasi(y, z, 4, (n, j) => { k[n] = j; yozuv(`${VILN[h]} ochilmoqda… ${Math.min(99, Math.floor(Object.values(k).reduce((a, b) => a + b, 0) / jami * 100))}%`); }); } catch (x) { console.warn(x.message); throw new Error(`${VILN[h]} ochilmadi, internet uzildi. Shu yozuvni bosing, qolgan joyidan davom etadi.`); }
    R = y; await O.belgila(y); yozuv("Ma'lumot yuklanmoqda…");
  })(); tayyor.catch(() => { const q = () => location.reload(); addEventListener("online", q); addEventListener("click", e => { if (e.target.closest("#yukX,#ilovaX")) q(); }); });
  let band = false; const tekshir = async () => { // orqa fonda: qolgan fayllar va saytdagi yangi nusxa. Yangisi to'liq kelgach sahifa almashadi
    if (band) return; band = true; try {
      const y = await O.saytdagi(); if (!y) return; if (O.bir(y, R)) return await O.hammasi(R, Object.keys(R.fayl), 1);
      await O.hammasi(y, Object.keys(y.fayl), 2); if (await O.belgila(y) && O.bir(await O.saqlangan(), y) && await O.butun(y)) { toast("Yangi ma'lumot keldi, sahifa yangilanmoqda…"); setTimeout(() => location.reload(), 1500); }
    } catch (e) { console.warn(e.message); } finally { band = false; }
  };
  const xom = async n => { await tayyor; return R.fayl[n] ? new Response(await O.ol(R, n)) : null; };
  const yech = n => { clearTimeout(t); t = setTimeout(() => ochiq.clear(), 2e4); if (!ochiq.has(n)) { const p = xom(n).then(r => r && new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); p.catch(() => ochiq.delete(n)); ochiq.set(n, p); } return ochiq.get(n); };
  const ber = (b, tur = "application/octet-stream") => b ? new Response(b, { headers: { "Content-Type": tur } }) : new Response("Bu ma'lumot telefonda yo'q.", { status: 404 });
  const yaqin = s => !R.sana["ndvi-yaqin"] || R.sana["ndvi-yaqin"].includes(s);
  window.fetch = async (u, o = {}) => {
    const y = new URL(u, location.href); if (y.origin !== location.origin || typeof u !== "string") return asl(u, o); const p = "/" + y.pathname.slice(location.pathname.replace(/[^/]*$/, "").length); let m;
    if ((o.method || "GET") !== "GET") {
      if (p !== "/api/izoh") return asl(u, o); // Andijon kompyuteriga boshqa viloyat izohi yuborilmaydi, shu telefonda qoladi
      const { kod, rec } = JSON.parse(o.body), l = JSON.parse(localStorage.getItem("agro-izoh") || "{}"); l[kod] = rec ?? null; localStorage.setItem("agro-izoh", JSON.stringify(l)); return new Response(null, { status: 204 });
    }
    if (p.startsWith("/data/")) return ber(await yech(p.slice(6)));
    if (p === "/api/holat") return ber(await yech("holat.json"), "application/json");
    if (p === "/api/fermerlar") return ber(null);
    if (m = /^\/api\/tayyor\/(\w+)$/.exec(p)) return await xom("tayyor-" + m[1]) || ber(null);
    if (m = /^\/api\/(ndvi|xlorofill|namlik)\/([\d-]+)$/.exec(p)) { await tayyor; const q = m[1] === "ndvi" && R.sana["ndvi-yaqin"]?.includes(m[2]) ? "ndvi-yaqin" : `${m[1]}-${m[2].slice(0, 4)}`, k = R.sana[q]?.indexOf(m[2]) ?? -1; if (k < 0) return ber(null); const b = await yech(q); return ber(b.slice(k * 2 * R.n, (k + 1) * 2 * R.n)); }
    return asl(u, o);
  };
  return { nom: VILN[h], tayyor, yaqin, tekshir };
}