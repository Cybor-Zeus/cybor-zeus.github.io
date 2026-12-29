// Bosh sahifa foni: haqiqiy bug'doy fotosurati shamoldagidek mayin tebranadi. O'zi yuradi, sichqonchaga bog'liq emas.
"use strict";
const shamol = (() => {
  const VS = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
  const FS = `precision highp float;varying vec2 v;uniform sampler2D r;uniform float t,ek,rs;
  // shamol to'lqini: chapdan o'ngga yuradi, kuchi vaqt o'tishi bilan o'zgaradi
  float esish(vec2 p){return .55+.3*sin(p.x*3.1+p.y*1.3-t*.55)+.15*sin(p.x*6.7-p.y*2.1-t*.83+1.7);}
  void main(){
    vec2 q=(v-.5)*(ek>rs?vec2(1.,rs/ek):vec2(ek/rs,1.))*.965+.5; // ekranni to'ldirish, chetida zaxira bilan
    vec2 p=vec2(q.x*rs,q.y);
    float g=esish(p),b=.35+.65*q.y; // boshoq uchi poyadan ko'proq tebranadi
    float s=sin(t*1.25+p.x*5.3+p.y*1.1)*.6+sin(t*1.9+p.x*9.1-p.y*2.3+.8)*.27+sin(t*2.7+p.x*14.+p.y*3.7)*.13;
    vec2 d=vec2((.45*g+s*g)*.0068,-abs(s)*g*.0011)*b;
    vec3 c=texture2D(r,vec2(q.x-d.x/rs*1.5,q.y-d.y)).rgb;
    c*=1.+(g-.55)*.09; // to'lqin o'tganda yorug'lik salgina o'ynaydi
    gl_FragColor=vec4(c,1.);
  }`;
  let gl, U, kadr = 0, t = 0, oldin = 0, tayyor = false, rs = 1.5;
  function chiz() {
    const c = gl.canvas, k = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform1f(U.t, t); gl.uniform1f(U.ek, w / h); gl.uniform1f(U.rs, rs); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function qadam(n) { kadr = requestAnimationFrame(qadam); t += Math.min(.05, (n - oldin) / 1000); oldin = n; chiz(); }
  function yoq() { cancelAnimationFrame(kadr); kadr = 0; }
  function sozla() { // WebGL bo'lmasa, harakatsiz rasm qoladi
    const im = $("#rasm"), c = $("#shamol"); gl = c.getContext("webgl", { antialias: false, alpha: false }); if (!gl) return false;
    const sh = (tur, m) => { const s = gl.createShader(tur); gl.shaderSource(s, m); gl.compileShader(s); gl.attachShader(P, s); }, P = gl.createProgram();
    sh(gl.VERTEX_SHADER, VS); sh(gl.FRAGMENT_SHADER, FS); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(P)); return false; }
    gl.useProgram(P); U = { t: gl.getUniformLocation(P, "t"), ek: gl.getUniformLocation(P, "ek"), rs: gl.getUniformLocation(P, "rs") };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    let m = im; const mx = gl.getParameter(gl.MAX_TEXTURE_SIZE); rs = im.naturalWidth / im.naturalHeight; if (im.naturalWidth > mx) { m = document.createElement("canvas"); m.width = mx; m.height = Math.round(mx / rs); m.getContext("2d").drawImage(im, 0, 0, m.width, m.height); }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m);
    for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q);
    c.hidden = false; return true;
  }
  let kerak = false;
  addEventListener("DOMContentLoaded", () => {
    const c = $("#shamol"); c.addEventListener("webglcontextlost", e => { e.preventDefault(); yoq(); tayyor = false; c.hidden = true; }); c.addEventListener("webglcontextrestored", () => { tayyor = sozla(); ber(kerak); });
    $("#rasm").decode().then(() => { tayyor = sozla(); ber(kerak); }, () => { }); addEventListener("resize", () => { if (tayyor && !kadr) chiz(); });
  });
  function ber(ha) { kerak = ha; if (!tayyor) return; if (!ha) { yoq(); chiz(); return; } if (!kadr) { oldin = performance.now(); kadr = requestAnimationFrame(qadam); } }
  return ber;
})();
