// ============================================================
//  V y J Confecciones · Probador virtual
//  - Un pasillo 3D con las prendas colgadas: al deslizar (dedo, mouse, rueda o flechas) se avanza a otra prenda.
//  - El maniquí se "pone" la prenda elegida (la foto del producto recortada con la forma de la prenda).
//  - El cliente puede subir una foto de su cara: se ajusta sobre la cabeza y NO sale de su dispositivo.
// ============================================================
(function () {
  const $ = (s) => document.getElementById(s);
  if (!$("probador")) return;
  const PASO = 520;             // distancia entre prendas dentro del pasillo
  let idx = 0, lista = [];
  const LARGA = /HOODIE|SWEAT|BUZO|CHAQUETA|POLER|SACO/i;
  const FORMAS = {
    corta: "M128,110 C112,116 96,114 84,124 C72,134 70,150 68,172 L64,224 L93,230 L95,222 L97,300 C99,330 96,350 96,362 L204,362 C204,350 201,330 203,300 L205,222 L207,230 L236,224 L232,172 C230,150 228,134 216,124 C204,114 188,116 172,110 C166,123 134,123 128,110 Z",
    larga: "M128,110 C112,116 96,114 84,124 C72,134 70,150 68,172 L59,300 C57,330 59,380 61,414 L88,416 C86,382 86,350 88,320 L94,222 L97,300 C99,330 96,350 96,362 L204,362 C204,350 201,330 203,300 L206,222 L212,320 C214,350 214,382 212,416 L239,414 C241,380 243,330 241,300 L232,172 C230,150 228,134 216,124 C204,114 188,116 172,110 C166,123 134,123 128,110 Z",
  };
  const seguro = (u) => (typeof srcSeguro === "function" ? srcSeguro(u) : u);
  const esc2 = (t) => (typeof esc === "function" ? esc(t) : String(t));

  // ---------- Pasillo ----------
  function construir() {
    lista = Object.keys(productos).map((id) => Object.assign({ id }, productos[id]));
    const mundo = $("pasilloMundo");
    const largo = Math.max(1, lista.length) * PASO + 1600;
    let html = `<div class="pas-suelo" style="height:${largo}px"></div><div class="pas-techo" style="height:${largo}px"></div>
      <div class="pas-pared izq" style="width:${largo}px"></div><div class="pas-pared der" style="width:${largo}px"></div>`;
    lista.forEach((p, i) => {
      const lado = i % 2 === 0 ? "izq" : "der";
      html += `<div class="pas-percha ${lado}" data-i="${i}" style="--z:${-i * PASO - 250}px">
        <span class="pas-gancho"></span><img src="${esc2(seguro(p.img))}" alt=""/><em>${esc2(p.nombre)}</em></div>`;
    });
    mundo.innerHTML = html;
    if (idx >= lista.length) idx = 0;
    ir(idx, true);
  }
  function ir(i, sinAnim) {
    if (!lista.length) return;
    idx = (i + lista.length) % lista.length;
    const mundo = $("pasilloMundo");
    mundo.style.transition = sinAnim ? "none" : "";
    mundo.style.transform = `translateZ(${idx * PASO}px)`;
    document.querySelectorAll(".pas-percha").forEach((el) => {
      const i2 = Number(el.dataset.i);
      el.classList.toggle("activa", i2 === idx);
      el.classList.toggle("pasada", i2 < idx || i2 > idx + 5); // las que ya quedaron atrás (o muy lejos) se ocultan
    });
    vestir(lista[idx]);
  }
  function vestir(p) {
    const forma = LARGA.test(p.cat || "") ? "larga" : "corta";
    const cp = `url(#cp${forma === "larga" ? "Larga" : "Corta"})`;
    ["prendaFondo", "prendaImg", "prendaSombra", "prendaSombraV", "prendaPliegues"].forEach((k) => $(k).setAttribute("clip-path", cp));
    $("prendaBorde").setAttribute("d", FORMAS[forma]);
    $("prendaFondo").setAttribute("fill", (p.colores && p.colores[0]) || "#1a1a1a");
    const img = $("prendaImg");
    img.style.opacity = 0;
    img.setAttribute("href", seguro(p.img));
    setTimeout(() => { img.style.opacity = 1; }, 60);
    $("probCat").textContent = p.cat || "";
    $("probNombre").textContent = p.nombre || "";
    $("probPrecio").textContent = typeof dinero === "function" ? dinero(p.precio) : "$" + p.precio;
    if (window.tianaOpina) window.tianaOpina(p, !!(typeof cara !== "undefined" && cara.url));
  }
  window.probadorActualizar = construir;
  window.probadorActual = () => lista[idx];

  $("probPrev").addEventListener("click", () => ir(idx - 1));
  $("probNext").addEventListener("click", () => ir(idx + 1));
  $("probVer").addEventListener("click", () => { if (lista[idx] && typeof abrirModal === "function") abrirModal(lista[idx].id); });
  document.getElementById("pasilloMundo").addEventListener("click", (e) => { const c = e.target.closest(".pas-percha"); if (c) ir(Number(c.dataset.i)); });

  // Deslizar con el dedo o el mouse sobre la escena
  const escena = $("probEscena");
  let x0 = null, t0 = 0;
  escena.addEventListener("pointerdown", (e) => { if (e.target.closest("#cabezaZona, .prob-flecha")) return; x0 = e.clientX; t0 = Date.now(); });
  window.addEventListener("pointerup", (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40 && Date.now() - t0 < 900) ir(idx + (dx < 0 ? 1 : -1));
  });
  // Rueda del mouse (horizontal o con Shift) y teclado
  let ruedaT = 0;
  escena.addEventListener("wheel", (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!d) return;
    e.preventDefault();
    if (Date.now() - ruedaT < 450) return;
    ruedaT = Date.now(); ir(idx + (d > 0 ? 1 : -1));
  }, { passive: false });
  escena.tabIndex = 0;
  escena.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") ir(idx + 1); if (e.key === "ArrowLeft") ir(idx - 1); });

  // ---------- Foto de la cara (solo en el dispositivo) ----------
  const cara = { url: null, w: 0, h: 0, zoom: 110, cx: 150, cy: 58 };
  function pintarCara() {
    const el = $("caraImg");
    if (!cara.url) { el.removeAttribute("href"); $("probAjuste").hidden = true; return; }
    const r = cara.w / cara.h, alto = cara.zoom, ancho = alto * r;
    el.setAttribute("href", cara.url);
    el.setAttribute("width", ancho); el.setAttribute("height", alto);
    el.setAttribute("x", cara.cx - ancho / 2); el.setAttribute("y", cara.cy - alto / 2);
    $("probAjuste").hidden = false;
  }
  $("probFoto").addEventListener("change", async () => {
    const f = $("probFoto").files[0]; $("probFoto").value = "";
    if (!f || !/^image\//.test(f.type)) return;
    try {
      const bmp = await createImageBitmap(f);
      const k = Math.min(1, 700 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      cara.url = c.toDataURL("image/jpeg", 0.9); cara.w = c.width; cara.h = c.height;
      cara.zoom = 110; cara.cx = 150; cara.cy = 58;
      // Si el navegador sabe detectar caras, centra la cara automáticamente.
      if ("FaceDetector" in window) {
        try {
          const caras = await new window.FaceDetector({ fastMode: true }).detect(c);
          if (caras[0]) {
            const b = caras[0].boundingBox, escala = 66 / b.height; // la cara ocupa ~66 px de alto en la cabeza
            cara.zoom = c.height * escala;
            cara.cx = 150 - (b.x + b.width / 2 - c.width / 2) * escala;
            cara.cy = 60 - (b.y + b.height / 2 - c.height / 2) * escala;
          }
        } catch (e) { /* sin detección: se ajusta a mano */ }
      }
      tonoPiel(c);
      $("probZoom").value = Math.max(60, Math.min(260, Math.round(cara.zoom)));
      pintarCara();
      if (typeof mostrarToast === "function") mostrarToast("✓ FOTO LISTA: ARRÁSTRALA PARA ACOMODARLA");
      if (window.tianaOpina && lista[idx]) window.tianaOpina(lista[idx], true);
    } catch (e) { if (typeof mostrarToast === "function") mostrarToast("NO SE PUDO LEER ESA FOTO"); }
  });
  $("probZoom").addEventListener("input", () => { cara.zoom = Number($("probZoom").value); pintarCara(); });
  $("probQuitar").addEventListener("click", () => { cara.url = null; pintarCara(); tonoPiel(null); });
  // Iguala el color de piel del modelo (cuello, brazos, manos) con el de la foto, para que se vea natural.
  function tonoPiel(c) {
    const set = (a, b, d) => { $("piel1").setAttribute("stop-color", a); $("piel2").setAttribute("stop-color", b); $("piel3").setAttribute("stop-color", d); };
    if (!c) { set("#e8cdb0", "#c9a582", "#9c7a5c"); return; }
    try {
      const g = c.getContext("2d"), w = c.width, h = c.height;
      const d = g.getImageData(Math.round(w * 0.35), Math.round(h * 0.45), Math.max(1, Math.round(w * 0.3)), Math.max(1, Math.round(h * 0.15))).data;
      let r = 0, gg = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 16) { const R = d[i], G = d[i + 1], B = d[i + 2]; if (R > 60 && R > B && R >= G - 10) { r += R; gg += G; b += B; n++; } }
      if (n < 20) return;
      r /= n; gg /= n; b /= n;
      const hex = (k) => "#" + [r, gg, b].map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0")).join("");
      set(hex(1.08), hex(0.95), hex(0.72));
    } catch (e) { /* se queda el tono por defecto */ }
  }
  // Arrastrar la cara sobre la cabeza
  const svg = $("maniqui");
  let arr = null;
  const aSvg = (e) => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) * 300 / r.width, y: (e.clientY - r.top) * 640 / r.height }; };
  $("cabezaZona").addEventListener("pointerdown", (e) => { if (!cara.url) return; e.preventDefault(); e.stopPropagation(); const p = aSvg(e); arr = { x: p.x - cara.cx, y: p.y - cara.cy }; $("cabezaZona").setPointerCapture(e.pointerId); });
  $("cabezaZona").addEventListener("pointermove", (e) => { if (!arr) return; const p = aSvg(e); cara.cx = p.x - arr.x; cara.cy = p.y - arr.y; pintarCara(); });
  $("cabezaZona").addEventListener("pointerup", () => { arr = null; });
  $("cabezaZona").style.touchAction = "none";

  construir();
})();
