// ============================================================
//  V y J Confecciones · Cuenta del cliente (registro con Google) y descuentos
//  - El cliente entra con su cuenta de Google y completa nombre + WhatsApp.
//  - Con su perfil completo, el carrito aplica el descuento que fija el administrador.
//  - Si la cuenta es de un administrador, aparece el enlace "Panel".
// ============================================================
(function () {
  const $ = (s) => document.querySelector(s);
  const estado = { user: null, perfil: null, descuento: 0, admin: false };
  window.VYJ_CUENTA = {
    descuento: () => (estado.user && estado.perfil ? estado.descuento : 0),
    resumen: () => (estado.user && estado.perfil ? `${estado.perfil.nombre} · ${estado.perfil.telefono}${estado.user.email ? " · " + estado.user.email : ""}` : ""),
  };
  const refrescarCarrito = () => { if (typeof pintarCarrito === "function") pintarCarrito(); };

  // ---------- Aviso de cookies ----------
  try {
    if (!localStorage.getItem("vyj_cookies_ok")) $("#cookiesAviso").hidden = false;
  } catch (e) { $("#cookiesAviso").hidden = false; }
  $("#cookiesOk").addEventListener("click", () => { $("#cookiesAviso").hidden = true; try { localStorage.setItem("vyj_cookies_ok", "1"); } catch (e) { /* sin almacenamiento */ } });

  const app = window.vyjApp && window.vyjApp();
  const abrir = () => { $("#regOverlay").classList.add("activo"); document.body.style.overflow = "hidden"; };
  const cerrar = () => { $("#regOverlay").classList.remove("activo"); document.body.style.overflow = ""; };
  $("#regCerrar").addEventListener("click", cerrar);
  $("#regOverlay").addEventListener("click", (e) => { if (e.target.id === "regOverlay") cerrar(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrar(); });

  if (!app || !firebase.auth) {
    $("#btnRegistro").addEventListener("click", () => { abrir(); $("#regErr1").textContent = "El registro estará disponible muy pronto."; $("#btnGoogle").disabled = true; });
    return;
  }
  const auth = app.auth(), db = app.firestore();
  auth.languageCode = "es";

  function pintarCta() {
    const t = $("#regTexto"), b = $("#btnRegistro");
    if (estado.admin) {
      t.innerHTML = "<strong>✦ Sesión de administrador</strong><span>Desde el panel subes productos, cambias precios y fijas el descuento para clientes.</span>";
      b.textContent = "Ir al panel →"; b.dataset.modo = "panel";
    } else if (estado.user && estado.perfil) {
      const d = estado.descuento;
      t.innerHTML = "";
      const s1 = document.createElement("strong"); s1.textContent = `✦ Hola, ${estado.perfil.nombre.split(" ")[0]}`;
      const s2 = document.createElement("span"); s2.textContent = d > 0 ? `Tienes ${d} % de descuento en tus pedidos: se aplica solo en tu carrito.` : "Tu cuenta está lista. Te avisaremos de nuestras próximas promociones.";
      t.append(s1, s2); b.textContent = "Cerrar sesión"; b.dataset.modo = "salir";
    } else if (estado.user) {
      t.innerHTML = "<strong>✦ Completa tu registro</strong><span>Solo falta tu nombre y tu WhatsApp para activar tus descuentos.</span>";
      b.textContent = "Completar →"; b.dataset.modo = "completar";
    } else {
      t.innerHTML = "<strong>✦ Regístrate y accede a descuentos</strong><span>Crea tu cuenta gratis con Google y recibe precios especiales en tus pedidos.</span>";
      b.textContent = "Registrarme →"; b.dataset.modo = "entrar";
    }
    $("#navAdmin").hidden = !estado.admin;
  }
  function mostrarPaso2() {
    $("#regPaso1").hidden = true; $("#regPaso2").hidden = false;
    $("#regNombre").value = (estado.perfil && estado.perfil.nombre) || (estado.user && estado.user.displayName) || "";
    $("#regTel").value = (estado.perfil && estado.perfil.telefono) || "";
    $("#regAcepta").checked = !!estado.perfil;
  }

  $("#btnRegistro").addEventListener("click", () => {
    const modo = $("#btnRegistro").dataset.modo;
    if (modo === "salir") { auth.signOut(); return; }
    if (modo === "panel") { location.href = "admin.html"; return; }
    $("#regErr1").textContent = ""; $("#regErr2").textContent = "";
    if (modo === "completar") mostrarPaso2(); else { $("#regPaso1").hidden = false; $("#regPaso2").hidden = true; }
    abrir();
  });
  $("#navCuenta").addEventListener("click", (e) => { e.preventDefault(); document.getElementById("registro").scrollIntoView({ behavior: "smooth", block: "center" }); });

  $("#btnGoogle").addEventListener("click", async () => {
    $("#regErr1").textContent = "";
    const prov = new firebase.auth.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: "select_account" });
    try { await auth.signInWithPopup(prov); }
    catch (err) {
      if (/popup-blocked|operation-not-supported/.test(err.code)) { try { await auth.signInWithRedirect(prov); return; } catch (e2) { err = e2; } }
      if (!/popup-closed|cancelled-popup/.test(err.code)) $("#regErr1").textContent = /too-many/.test(err.code) ? "Demasiados intentos. Espera unos minutos." : "No se pudo entrar con Google. Inténtalo de nuevo.";
    }
  });

  $("#regPaso2").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#regErr2"); err.textContent = "";
    const nombre = $("#regNombre").value.trim().replace(/\s+/g, " ");
    const tel = $("#regTel").value.replace(/[^0-9+]/g, "");
    if (nombre.length < 3) { err.textContent = "Escribe tu nombre."; return; }
    if (!/^\+?[0-9]{9,15}$/.test(tel)) { err.textContent = "Escribe un número válido (ej. 0991234567)."; return; }
    if (!$("#regAcepta").checked) { err.textContent = "Debes aceptar los términos y la política de privacidad."; return; }
    $("#regGuardar").disabled = true;
    try {
      const datos = { nombre: nombre.slice(0, 60), telefono: tel, email: estado.user.email || "", acepta: true, actualizado: firebase.firestore.FieldValue.serverTimestamp() };
      if (!estado.perfil) datos.creado = firebase.firestore.FieldValue.serverTimestamp();
      await db.doc("clientes/" + estado.user.uid).set(datos, { merge: true });
      estado.perfil = { nombre: datos.nombre, telefono: tel };
      pintarCta(); refrescarCarrito(); cerrar();
      if (typeof mostrarToast === "function") mostrarToast(estado.descuento > 0 ? `✓ LISTO: ${estado.descuento} % DE DESCUENTO ACTIVO` : "✓ REGISTRO COMPLETO");
    } catch (e2) { err.textContent = "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo."; }
    finally { $("#regGuardar").disabled = false; }
  });

  db.doc("config/tienda").onSnapshot((d) => {
    const v = d.exists ? Number(d.data().descuentoRegistrados) : 0;
    estado.descuento = v >= 0 && v <= 50 ? v : 0; pintarCta(); refrescarCarrito();
  }, () => {});

  auth.onAuthStateChanged(async (user) => {
    estado.user = user; estado.perfil = null; estado.admin = false;
    if (user) {
      const [p, a] = await Promise.all([
        db.doc("clientes/" + user.uid).get().then((d) => (d.exists ? d.data() : null), () => null),
        db.doc("admins/" + user.uid).get().then((d) => d.exists, () => false),
      ]);
      estado.perfil = p && p.nombre && p.telefono ? p : null; estado.admin = a;
      if (!estado.perfil && !a) { mostrarPaso2(); abrir(); }
    }
    pintarCta(); refrescarCarrito();
  });
  pintarCta();
})();
