// ============================================================
// DATOS PRODUCTOS
// ============================================================
// Productos de ejemplo: se muestran si aún no hay conexión con la base de datos.
let productos = {
  1: {
    nombre: "Kaoru Hana — Birthday",
    precio: 39.99,
    cat: "SWEATSHIRT",
    desc: "Sweatshirt oversized con arte de Kaoru Hana edición cumpleaños. Tela 100% algodón premium, gramaje 380g.",
    img: "img/prenda1.png",
    colores: ["#f5f0e8", "#1a1a1a"],
  },
  2: {
    nombre: "Hoodie Gojo — Oversize",
    precio: 34.99,
    cat: "HOODIE",
    desc: "Hoodie oversize con diseño exclusivo de Gojo. Fleece interior suave, capucha doble capa.",
    img: "img/prenda2.png",
    colores: ["#1a1a1a", "#2d2d2d"],
  },
  3: {
    nombre: "Toji Fushiguro — Buzo",
    precio: 34.99,
    cat: "HOODIE",
    desc: "Buzo con estampado full back de Toji Fushiguro en alta definición. Fleece interior y puños reforzados.",
    img: "img/prenda3.png",
    colores: ["#1a1a1a", "#3d2040"],
  },
  4: {
    nombre: "Tee Sanji — One Piece",
    precio: 22.99,
    cat: "T-SHIRT",
    desc: "Camiseta oversized con ilustración de Sanji en modo Ifrit Jambe. 100% algodón ring-spun.",
    img: "img/prenda4.png",
    colores: ["#1a1a1a", "#c8a800"],
  },
  5: {
    nombre: "Tee Zero Two — DITF",
    precio: 22.99,
    cat: "T-SHIRT",
    desc: "Camiseta con arte de Zero Two de Darling in the FranXX. Estampado DTF resistente al lavado.",
    img: "img/prenda5.png",
    colores: ["#1a1a1a", "#8b0000"],
  },
};
const WHATSAPP = "593981379696";
const dinero = (n) => "$" + Number(n).toFixed(2);

// ============================================================
// CURSOR PERSONALIZADO
// ============================================================
const dot  = document.getElementById("cursorDot");
const ring = document.getElementById("cursorRing");

// Movimiento suave con requestAnimationFrame (sin recalcular la página en cada movimiento)
let mx = -100, my = -100, rx = -100, ry = -100, cursorActivo = false;
document.addEventListener("mousemove", (e) => {
  mx = e.clientX; my = e.clientY;
  if (!cursorActivo) { cursorActivo = true; requestAnimationFrame(moverCursor); }
}, { passive: true });
function moverCursor() {
  rx += (mx - rx) * 0.25; ry += (my - ry) * 0.25;
  dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
  ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
  if (Math.abs(mx - rx) > 0.3 || Math.abs(my - ry) > 0.3) requestAnimationFrame(moverCursor); else cursorActivo = false;
}

document.addEventListener("mousedown", () => {
  dot.classList.add("clicking");
  ring.classList.add("clicking");
});
document.addEventListener("mouseup", () => {
  dot.classList.remove("clicking");
  ring.classList.remove("clicking");
});

document.querySelectorAll("a, button, .prod-card, .hero-card-float").forEach((el) => {
  el.addEventListener("mouseenter", () => ring.classList.add("hovering"));
  el.addEventListener("mouseleave", () => ring.classList.remove("hovering"));
});

// ============================================================
// NAVBAR SCROLL
// ============================================================
window.addEventListener("scroll", () => {
  const nav = document.getElementById("navbar");
  nav.classList.toggle("scrolled", window.scrollY > 50);
});

// ============================================================
// CANVAS PARTÍCULAS
// ============================================================
const canvas = document.getElementById("bg-canvas");
const ctx    = canvas.getContext("2d");
let W, H, particles = [];

function resizeCanvas() {
  W = canvas.width  = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

for (let i = 0; i < (window.innerWidth < 700 ? 18 : 32); i++) {
  particles.push({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: Math.random() * 1.5 + 0.3,
    dx: (Math.random() - 0.5) * 0.3,
    dy: (Math.random() - 0.5) * 0.3,
    o: Math.random() * 0.4 + 0.1,
  });
}

let ultimoCuadro = 0;
function drawParticles(t) {
  requestAnimationFrame(drawParticles);
  if (document.hidden || t - ultimoCuadro < 33) return; // ~30 cuadros por segundo y nada si la pestaña no se ve
  ultimoCuadro = t;
  ctx.clearRect(0, 0, W, H);
  particles.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(200,169,110,${p.o})`;
    ctx.fill();
    p.x += p.dx;
    p.y += p.dy;
    if (p.x < 0 || p.x > W) p.dx *= -1;
    if (p.y < 0 || p.y > H) p.dy *= -1;
  });
}
requestAnimationFrame(drawParticles);

// ============================================================
// CARDS 3D — EFECTO MOUSE
// ============================================================
function vincularTarjeta(card) {
  const inner = card.querySelector(".prod-card-inner");
  const shine = card.querySelector(".prod-shine");

  card.addEventListener("mousemove", (e) => {
    const rect   = card.getBoundingClientRect();
    const x      = e.clientX - rect.left;
    const y      = e.clientY - rect.top;
    const cx     = rect.width  / 2;
    const cy     = rect.height / 2;
    const rotY   =  ((x - cx) / cx) * 12;
    const rotX   = -((y - cy) / cy) * 12;

    inner.style.transform = `rotateY(${rotY}deg) rotateX(${rotX}deg) scale(1.03)`;

    if (shine) {
      shine.style.opacity  = "1";
      shine.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(255,255,255,0.12) 0%, transparent 65%)`;
    }
  });

  card.addEventListener("mouseleave", () => {
    inner.style.transform = "rotateY(0deg) rotateX(0deg) scale(1)";
    if (shine) shine.style.opacity = "0";
  });
}

// ============================================================
// HERO CARDS — PARALLAX MOUSE
// ============================================================
const heroCards = document.getElementById("heroCards");
if (heroCards) {
  let parTick = false;
  document.addEventListener("mousemove", (e) => {
    if (parTick || window.scrollY > window.innerHeight) return; // solo cuando la portada se ve
    parTick = true; requestAnimationFrame(() => { parTick = false; });
    const cx = window.innerWidth  / 2;
    const cy = window.innerHeight / 2;
    const dx = (e.clientX - cx) / cx;
    const dy = (e.clientY - cy) / cy;

    heroCards.querySelectorAll(".hero-card-float").forEach((card, i) => {
      const depth = (i + 1) * 8;
      card.style.translate = `${dx * depth}px ${dy * depth}px`; // propiedad aparte: no se acumula con la animación
    });
  });
}

// ============================================================
// TALLAS
// ============================================================
document.getElementById("tallasWrap").addEventListener("click", (e) => {
  const btn = e.target.closest(".talla-btn"); if (!btn) return;
  document.querySelectorAll(".talla-btn").forEach((b) => b.classList.remove("activa"));
  btn.classList.add("activa");
});

// ============================================================
// MODAL
// ============================================================
let carrito = [];        // { id, talla, color }
let productoActual = null;
let colorActual = null;

function abrirModal(id) {
  const p   = productos[id];
  productoActual = id;
  // Cada producto se abre de frente, sin la rotación del anterior.
  currentRot = 0;
  imgModal.style.transform = "";
  imgModal.style.animation = "";
  colorActual = p.colores[0];
  const overlay = document.getElementById("modalOverlay");

  document.getElementById("modalImgSrc").src  = srcSeguro(p.img);
  document.getElementById("modalImgSrc").alt  = p.nombre;
  document.getElementById("modalNombre").textContent = p.nombre;
  document.getElementById("modalPrecio").textContent = dinero(p.precio);
  document.getElementById("modalCat").textContent    = p.cat;
  document.getElementById("modalDesc").textContent   = p.desc;

  const tallas = p.tallas || ["S", "M", "L", "XL", "XXL"];
  const tw = document.getElementById("tallasWrap");
  tw.innerHTML = tallas.map((t, i) => `<button class="talla-btn${i === 0 ? " activa" : ""}">${esc(t)}</button>`).join("");
  const coloresDiv = document.getElementById("modalColores");
  coloresDiv.innerHTML = "";
  p.colores.forEach((c) => {
    const span = document.createElement("span");
    span.className = "color-circulo" + (c === colorActual ? " activo" : "");
    span.style.background = colorSeguro(c);
    span.title = nombreColor(p, c);
    span.addEventListener("click", () => {
      colorActual = c;
      coloresDiv.querySelectorAll(".color-circulo").forEach((x) => x.classList.remove("activo"));
      span.classList.add("activo");
    });
    coloresDiv.appendChild(span);
  });

  overlay.classList.add("activo");
  document.body.style.overflow = "hidden";
}

function cerrarModal() {
  document.getElementById("modalOverlay").classList.remove("activo");
  document.body.style.overflow = "";
}

document.getElementById("modalOverlay").addEventListener("click", (e) => {
  if (e.target === document.getElementById("modalOverlay")) cerrarModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") cerrarModal();
});

// ============================================================
// CATÁLOGO: se dibuja desde los datos (y desde la base de datos si está conectada)
// ============================================================
function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function srcSeguro(u) { u = String(u || ""); return /^(data:image\/(png|jpe?g|webp);base64,|img\/|https:\/\/)/i.test(u) ? u : "img/prenda1.png"; }
function colorSeguro(c) { return /^#[0-9a-f]{6}$/i.test(String(c)) ? c : "#1a1a1a"; }
function pintarCatalogo() {
  const grid = document.getElementById("productosGrid");
  const ids = Object.keys(productos);
  grid.innerHTML = ids.map((id, i) => {
    const p = productos[id];
    return `<div class="prod-card" data-id="${esc(id)}"><div class="prod-card-inner"><div class="prod-card-face">
      <div class="prod-img-wrap"><img src="${esc(srcSeguro(p.img))}" alt="${esc(p.nombre)}" loading="lazy"/><div class="prod-shine"></div>
        <span class="prod-num">${String(i + 1).padStart(2, "0")}</span><span class="prod-badge">${esc(p.cat)}</span></div>
      <div class="prod-info"><div><p class="prod-nombre">${esc(p.nombre)}</p><p class="prod-precio">${dinero(p.precio)}</p></div>
        <div class="prod-footer"><div class="prod-colores">${(p.colores || []).slice(0, 4).map((c) => `<span class="mini-color" style="background:${colorSeguro(c)}"></span>`).join("")}</div>
          <button class="prod-ver-btn" data-ver="${esc(id)}">VER →</button></div></div>
    </div></div></div>`;
  }).join("") || '<p class="carrito-vacio">Pronto subiremos nuevos productos.</p>';
  grid.querySelectorAll(".prod-card").forEach(vincularTarjeta);
  const st = document.getElementById("statDisenos"); if (st) st.textContent = ids.length;
  if (window.probadorActualizar) window.probadorActualizar();
}
document.getElementById("productosGrid").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ver]"); if (b) abrirModal(b.dataset.ver);
});
pintarCatalogo();
// Productos reales desde la base de datos (los sube el administrador).
(function cargarDesdeBase() {
  try {
    const app = window.vyjApp ? window.vyjApp() : null; if (!app) return;
    app.firestore().collection("productos").where("activo", "==", true).onSnapshot((snap) => {
      if (snap.empty) return; // sin productos subidos: se quedan los de ejemplo
      const lista = snap.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort((a, b) => (a.orden || 0) - (b.orden || 0));
      productos = {};
      lista.forEach((p) => { productos[p.id] = { nombre: p.nombre, precio: Number(p.precio) || 0, cat: p.cat || "PRENDA", desc: p.desc || "", img: p.img, colores: (p.colores || []).filter((c) => /^#[0-9a-f]{6}$/i.test(c)), coloresNombres: p.coloresNombres || [], tallas: p.tallas && p.tallas.length ? p.tallas : null }; });
      carrito = carrito.filter((it) => productos[it.id]);
      pintarCatalogo(); pintarCarrito();
    }, () => {});
  } catch (e) { /* si falla, quedan los productos de ejemplo */ }
})();

// Agregar al carrito
const NOMBRE_COLOR = { "#f5f0e8": "Blanco hueso", "#1a1a1a": "Negro", "#2d2d2d": "Gris oscuro", "#3d2040": "Morado", "#c8a800": "Mostaza", "#8b0000": "Vino" };
function nombreColor(p, c) { const i = (p.colores || []).indexOf(c); return (p.coloresNombres && p.coloresNombres[i]) || NOMBRE_COLOR[c] || "Color elegido"; }
function tallaActual() { const b = document.querySelector(".talla-btn.activa"); return b ? b.textContent.trim() : "M"; }
function pintarCarrito() {
  const lista = document.getElementById("carritoLista");
  document.getElementById("carritoBadge").textContent = carrito.length;
  if (!carrito.length) { lista.innerHTML = '<p class="carrito-vacio">Tu carrito está vacío.</p>'; }
  else {
    lista.innerHTML = "";
    carrito.forEach((it, i) => {
      const p = productos[it.id];
      const row = document.createElement("div");
      row.className = "carrito-item";
      row.innerHTML = `<img src="${esc(srcSeguro(p.img))}" alt=""/><div class="ci-info"><strong></strong><span></span></div><b>${dinero(p.precio)}</b><button class="ci-quitar" aria-label="Quitar">✕</button>`;
      row.querySelector("strong").textContent = p.nombre;
      row.querySelector("span").textContent = `Talla ${it.talla} · ${nombreColor(p, it.color)}`;
      row.querySelector(".ci-quitar").addEventListener("click", () => { carrito.splice(i, 1); pintarCarrito(); });
      lista.appendChild(row);
    });
  }
  const t = totales();
  const dz = document.getElementById("carritoDesc");
  dz.hidden = !(t.pct > 0 && carrito.length);
  dz.textContent = `Descuento de cliente registrado (${t.pct} %): −${dinero(t.desc)} · antes ${dinero(t.bruto)}`;
  document.getElementById("carritoTotal").textContent = dinero(t.total);
  const inv = document.getElementById("carritoInvita");
  if (inv) inv.hidden = !!(t.pct > 0 || !window.VYJ_CUENTA || window.VYJ_CUENTA.resumen());
}
function totales() {
  const bruto = Math.round(carrito.reduce((t, it) => t + productos[it.id].precio, 0) * 100) / 100;
  const pct = window.VYJ_CUENTA ? window.VYJ_CUENTA.descuento() : 0;
  const desc = Math.round(bruto * pct) / 100;
  return { bruto, pct, desc, total: Math.round((bruto - desc) * 100) / 100 };
}
function abrirCarrito() { pintarCarrito(); document.getElementById("carritoOverlay").classList.add("activo"); document.body.style.overflow = "hidden"; }
function cerrarCarrito() { document.getElementById("carritoOverlay").classList.remove("activo"); document.body.style.overflow = ""; }
document.getElementById("btnCarrito").addEventListener("click", abrirCarrito);
document.getElementById("carritoCerrar").addEventListener("click", cerrarCarrito);
document.getElementById("carritoOverlay").addEventListener("click", (e) => { if (e.target.id === "carritoOverlay") cerrarCarrito(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarCarrito(); });
document.getElementById("btnPedir").addEventListener("click", () => {
  if (!carrito.length) { mostrarToast("TU CARRITO ESTÁ VACÍO"); return; }
  const lineas = carrito.map((it, i) => `${i + 1}. ${productos[it.id].nombre} — Talla ${it.talla}, ${nombreColor(productos[it.id], it.color)} — ${dinero(productos[it.id].precio)}`);
  const t = totales();
  const cliente = window.VYJ_CUENTA ? window.VYJ_CUENTA.resumen() : "";
  let msg = `Hola V y J Confecciones, quiero hacer este pedido:\n${lineas.join("\n")}`;
  if (t.pct > 0) msg += `\nSubtotal: ${dinero(t.bruto)}\nDescuento cliente registrado (${t.pct} %): −${dinero(t.desc)}`;
  msg += `\nTotal: ${dinero(t.total)}`;
  if (cliente) msg += `\nCliente registrado: ${cliente}`;
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
});
document.getElementById("btnAgregar").addEventListener("click", () => {
  if (!productoActual) return;
  carrito.push({ id: productoActual, talla: tallaActual(), color: colorActual });
  pintarCarrito();
  mostrarToast("✓ AGREGADO AL CARRITO");
  cerrarModal();
});

// ============================================================
// TOAST
// ============================================================
function mostrarToast(msg) {
  const t = document.getElementById("gestureToast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

// ============================================================
// DRAG PARA ROTAR EN MODAL
// ============================================================
const visor    = document.getElementById("modalVisor");
const imgModal = document.getElementById("modalImg");
let dragging   = false;
let startX     = 0;
let currentRot = 0;

// Funciona con mouse y con el dedo (celular).
visor.style.touchAction = "pan-y";
visor.addEventListener("pointerdown", (e) => {
  dragging = true;
  startX   = e.clientX;
});
window.addEventListener("pointerup",     () => { dragging = false; });
window.addEventListener("pointercancel", () => { dragging = false; });
window.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const delta = e.clientX - startX;
  currentRot += delta * 0.5;
  startX      = e.clientX;
  imgModal.style.transform = `rotateY(${currentRot}deg)`;
  imgModal.style.animation = "none";
});
// ============================================================
// VIDEOS — HOVER REPRODUCE / SALE PAUSA
// ============================================================
document.querySelectorAll(".video-card").forEach((card) => {
  const video   = card.querySelector("video");
  const overlay = card.querySelector(".video-overlay");
  const playBtn = card.querySelector(".play-icon");

  // Hover → reproduce
  card.addEventListener("mouseenter", () => {
    video.play().catch(() => {});
    overlay.style.opacity = "0.4";
    playBtn.textContent   = "⏸";
  });

  card.addEventListener("mouseleave", () => {
    video.pause();
    video.currentTime = 0;
    overlay.style.opacity = "1";
    playBtn.textContent   = "▶";
  });

  // Click → fullscreen
  card.addEventListener("click", () => {
    if (video.requestFullscreen)          video.requestFullscreen();
    else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
    video.muted = false;
    video.play().catch(() => {});
  });
});
// ============================================================
// MENÚ EN CELULAR
// ============================================================
(function () {
  const btn = document.getElementById("btnMenu"), links = document.querySelector(".nav-links");
  if (!btn || !links) return;
  const cerrar = () => { links.classList.remove("abierto"); btn.setAttribute("aria-expanded", "false"); btn.textContent = "☰"; };
  btn.addEventListener("click", () => {
    const abierto = links.classList.toggle("abierto");
    btn.setAttribute("aria-expanded", String(abierto));
    btn.textContent = abierto ? "✕" : "☰";
  });
  links.querySelectorAll("a").forEach((a) => a.addEventListener("click", cerrar));
})();
document.getElementById("carritoInvita").addEventListener("click", () => cerrarCarrito());
