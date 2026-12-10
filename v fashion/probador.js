// ============================================================
//  V y J Confecciones · Probador virtual
//  - Un pasillo 3D con las prendas colgadas: al deslizar (dedo, mouse, rueda o flechas) se avanza a otra prenda.
//  - El maniquí se "pone" la prenda elegida (la foto del producto recortada con la forma de la prenda).
//  - Si la prenda tiene foto con modelo real (sin fondo), se muestra al modelo en el pasillo; si no, la prenda en una vitrina.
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
    mostrarModelo(p);
    if (window.tianaOpina) window.tianaOpina(p, false);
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
  escena.addEventListener("pointerdown", (e) => { if (e.target.closest(".prob-flecha")) return; x0 = e.clientX; t0 = Date.now(); });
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

  // ---------- Modelo real (fotos con modelo que sube el administrador, ya sin fondo) ----------
  const cacheModelo = {};
  let generoModelo = "mujer";
  function db() { try { const a = window.vyjApp && window.vyjApp(); return a ? a.firestore() : null; } catch (e) { return null; } }
  async function fotoModelo(id, genero) {
    const k = id + "_" + genero;
    if (k in cacheModelo) return cacheModelo[k];
    const d = db(); if (!d) return (cacheModelo[k] = null);
    try { const s = await d.doc("modelos/" + k).get(); cacheModelo[k] = s.exists ? s.data().img : null; }
    catch (e) { cacheModelo[k] = null; }
    return cacheModelo[k];
  }
  async function mostrarModelo(p) {
    const pedida = p.id + generoModelo;
    let img = await fotoModelo(p.id, generoModelo);
    let gen = generoModelo;
    if (!img) { const otro = generoModelo === "mujer" ? "hombre" : "mujer"; img = await fotoModelo(p.id, otro); gen = otro; }
    if (!lista[idx] || lista[idx].id + generoModelo !== pedida) return; // el cliente ya pasó a otra prenda
    const real = $("modeloReal"), vit = $("vitrina"), man = $("maniqui");
    if (img) {
      $("modeloImg").src = img; $("modeloImg").alt = `Modelo (${gen}) con ${p.nombre}`;
      real.hidden = false; vit.hidden = true; man.style.display = "none";
      real.classList.remove("entra"); void real.offsetWidth; real.classList.add("entra");
    } else {
      // Sin foto con modelo: la prenda se muestra en una vitrina elegante.
      $("vitrinaImg").src = seguro(p.img); $("vitrinaImg").alt = p.nombre;
      vit.hidden = false; real.hidden = true; man.style.display = "none";
      vit.classList.remove("entra"); void vit.offsetWidth; vit.classList.add("entra");
    }
  }
  window.probadorGenero = (g) => { generoModelo = g === "hombre" ? "hombre" : "mujer"; if (lista[idx]) mostrarModelo(lista[idx]); };

  construir();
})();
