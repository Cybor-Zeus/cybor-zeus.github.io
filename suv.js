// "Suv monitoringi" bo'limi: suv omborlarining 12 oylik suv yuzasi (suv.json, sayt/suv_ombor.py hisoblaydi) va fon xaritasi tanlovi.
"use strict";
const SV = { d: null, k: 11, t: 0, i: 0, yur: 0, vil: "" }; // k: ko'rsatilayotgan oy, t: keyingi oyga o'tish ulushi, i: tanlangan ombor
const OYN = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"], oyN = m => OYN[+m.slice(5, 7) - 1];
const SUVF = [["tun", "Qorong'i"], ["topo", "Rangli"], ["esri", "Yo'ldosh"]];
const suvOy = (o, k) => { for (let j = k; j >= 0; j--) if (o.oy[j]) return o.oy[j]; return o.oy.find(Boolean); }; // bulutli oyda oldingi oyning surati turadi

MapView.prototype.p_suvq = function (c, s) {
  if (!SV.d || !suvmi()) return; const q = s / 2 ** 32, ox = this.ox * s, oy = this.oy * s;
  const yol = l => { c.beginPath(); for (const h of l) { for (let j = 0; j < h.length; j += 2) c[j ? "lineTo" : "moveTo"](h[j] * q - ox, h[j + 1] * q - oy); c.closePath(); } };
  for (const o of SV.d.ombor) {
    const b = o.bb; if (b[0] > this.ex || b[2] < this.ox || b[1] > this.ey || b[3] < this.oy) continue; const a = suvOy(o, SV.k), n = suvOy(o, Math.min(11, SV.k + 1));
    yol(o.eng.xy); c.fillStyle = "rgba(196,170,120,.45)"; c.fill("evenodd"); // yil davomida suv yetgan eng katta chegara: qurigan qismi shu rangda ochilib qoladi
    c.fillStyle = suvRang(a); yol(a.xy); c.globalAlpha = 1 - (n === a ? 0 : SV.t); c.fill("evenodd"); if (SV.t && n !== a) { c.fillStyle = suvRang(n); yol(n.xy); c.globalAlpha = SV.t; c.fill("evenodd"); }
    c.globalAlpha = 1; yol(o.eng.xy); c.strokeStyle = "#f3e3bd"; c.lineWidth = 1.1; c.stroke();
    const z = this.zoomOf(s); if (z > 9.6) { const x = ((b[0] + b[2]) / 2 - this.ox) * s, y = (b[3] - this.oy) * s + 14; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = "rgba(6,18,14,.85)"; c.fillStyle = "#9ff5ea"; c.lineWidth = 3.5; c.font = "600 13px Bahnschrift, 'Segoe UI', sans-serif"; const t = `${o.nom}, ${nf(suvGa(o))} ga`; c.strokeText(t, x, y); c.fillText(t, x, y); }
  }
};
const suvRang = a => { const r = a.rang || [38, 78, 84], k = Math.min(2, 135 / Math.max(...r, 1)); return `rgb(${r.map(x => Math.round(x * Math.max(1, k))).join()})`; }; // suvning shu oydagi suratdan olingan o'z rangi, faqat yorug'roq
const suvGa = o => { const a = suvOy(o, SV.k), b = suvOy(o, Math.min(11, SV.k + 1)); return a.ga + (b.ga - a.ga) * SV.t; };

function suvOch(on) { $("#p-xarita").classList.toggle("suvO1", on); $("#suvI").setAttribute("aria-expanded", on); } // telefonda omborlar oynasi ikonka bosilgandagina ochiladi
async function suvBolim(on) { // bo'limga kirilganda va undan chiqilganda
  const el = $("#suvK"); el.onclick = suvBos; el.hidden = !on; $("#suvI").onclick = () => suvOch(true); $("#suvL .ramp").style.background = `linear-gradient(90deg,${NAMP.slice(0, 7).join(",")})`; $("#suvL span i").style.background = NAMP[7]; if (!on) { suvOch(false); suvYur(false); map?.later("suvq"); return; }
  if (!SV.d) try {
    const d = await (await get("suv.json")).json(); d.ombor = d.ombor.filter(o => o.oy.filter(Boolean).length > 5);
    for (const o of d.ombor) { o.eng = o.oy.filter(Boolean).reduce((a, b) => b.ga > a.ga ? b : a); o.kam = o.oy.filter(Boolean).reduce((a, b) => b.ga < a.ga ? b : a); const b = o.bb = [1, 1, 0, 0]; for (const h of o.eng.xy) for (let j = 0; j < h.length; j += 2) { const x = h[j] / 2 ** 32, y = h[j + 1] / 2 ** 32; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } }
    SV.d = d; suvVil(SV.vil || new URLSearchParams(location.search).get("v") || "", true);
  } catch { el.innerHTML = "<p>Suv omborlari ma'lumoti hali tayyor emas.</p>"; return; }
  if (!suvmi()) return; suvChiz(); map.later("suvq");
}
function suvVil(v, jim) { SV.vil = v || ""; if (!SV.d) return; const i = SV.d.ombor.findIndex(o => o.vil === v); if (i >= 0 && SV.d.ombor[SV.i].vil !== v) SV.i = i; if (!jim && suvmi()) suvChiz(); }
function suvChiz() {
  const o = SV.d.ombor[SV.i], O = SV.d.oylar, M = o.eng.ga || 1, oyi = x => oyN(x.sana), G = [["andijon", "Andijon"], ["fargona", "Farg'ona"], ["namangan", "Namangan"]];
  $("#suvK").innerHTML = `<div class="suvB"><b>Suv omborlari</b><button class="btn pri" type="button" data-s="yur">${SV.yur ? "❚❚ To'xtatish" : "▶ 12 oyni ko'rsatish"}</button><button class="btn suvY" type="button" data-yop="1" aria-label="Yopish">✕</button></div>
  <select id="suvT" aria-label="Suv ombori">${G.map(([k, n]) => `<optgroup label="${E(n)}">${SV.d.ombor.map((x, i) => x.vil === k ? `<option value="${i}"${i === SV.i ? " selected" : ""}>${E(x.nom)}</option>` : "").join("")}</optgroup>`).join("")}</select>
  <p class="suvO"><b id="suvG"></b><span id="suvS"></span></p>
  <div class="suvD" role="group" aria-label="Oylar">${o.oy.map((x, k) => `<button type="button" data-k="${k}" title="${oyN(O[k])} ${O[k].slice(0, 4)}: ${x ? `${nf(x.ga)} ga, surat ${fd(x.sana)}` : "ochiq surat yo'q, bulutli"}" aria-label="${oyN(O[k])}, ${x ? nf(x.ga) + " gektar" : "ochiq surat yo'q"}"><i${x ? ` style="height:${Math.max(2, x.ga / M * 100)}%;background:${suvRang(x)}"` : ' class="yoq"'}></i><span>${oyN(O[k]).replace(/^iyu([nl])/, "iy$1").slice(0, 3)}</span></button>`).join("")}</div>
  <p class="hamI">Eng ko'p: <b>${oyi(o.eng)}, ${nf(o.eng.ga)} ga</b>. Eng kam: <b>${oyi(o.kam)}, ${nf(o.kam.ga)} ga</b>.<br>Suv yuzasi va rangi Sentinel-2 suratidan. Hajmi (kub metr) emas.${o.nom.startsWith("Andijon suv") ? " Qirg'iziston tomonidagi qismi ham kirgan." : ""}</p>
  <div class="seg uch" role="group" aria-label="Fon xaritasi">${SUVF.map(([k, n]) => `<button type="button" data-fon="${k}" aria-pressed="${(SOZ.fonSuv || "tun") === k}">${n}</button>`).join("")}</div>`;
  $("#suvT").onchange = e => { SV.i = +e.target.value; suvChiz(); const b = SV.d.ombor[SV.i].bb, m = Math.max(b[2] - b[0], b[3] - b[1]) * .15; map.fit([b[0] - m, b[1] - m, b[2] + m, b[3] + m + (b[3] - b[1] + 2 * m) * .9]); };
  suvBelgi();
}
function suvBelgi() { // faqat o'zgaradigan yozuv va ustunlar
  if (!$("#suvG")) return; const o = SV.d.ombor[SV.i], k = SV.t > .5 ? Math.min(11, SV.k + 1) : SV.k, m = SV.d.oylar[k];
  $("#suvG").textContent = `${oyN(m)[0].toUpperCase() + oyN(m).slice(1)} ${m.slice(0, 4)}`; $("#suvS").textContent = `${nf(suvGa(o))} ga${o.oy[k] ? "" : " (bulutli, oldingi surat)"}`;
  document.querySelectorAll(".suvD button").forEach((b, j) => b.setAttribute("aria-pressed", j === k));
}
function suvYur(on) {
  cancelAnimationFrame(SV.yur); SV.yur = 0; SV.t = 0; if (!on) { if (SV.d && suvmi()) { suvChiz(); map.later("suvq"); } return; }
  const t0 = performance.now(), B = 1300; const qadam = t => { // har oy 1,3 soniya: yarmi turadi, yarmida keyingi oyga silliq o'tadi
    const u = Math.max(0, t - t0) / B; if (!suvmi()) return suvYur(false); if (u >= 11.7) { SV.k = 11; return suvYur(false); }
    SV.k = Math.min(11, Math.floor(u)); SV.t = SV.k === 11 ? 0 : Math.max(0, (u % 1 - .45) / .55); suvBelgi(); map.paint("suvq"); SV.yur = requestAnimationFrame(qadam);
  }; SV.k = 0; SV.yur = requestAnimationFrame(qadam); suvChiz();
}
const suvBos = e => {
  const b = e.target.closest("button"); if (!b) return; const x = b.dataset;
  if (x.yop) { suvOch(false); $("#suvI").focus({ preventScroll: true }); } else if (x.s) suvYur(!SV.yur); else if (x.k) { suvYur(false); SV.k = +x.k; suvBelgi(); map.later("suvq"); } else if (x.fon) { SOZ.fonSuv = x.fon; saqla(); map.tun = x.fon; map.later("fon"); $("#manba").textContent = BASES[x.fon].by; suvChiz(); }
};
