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
    ["#btnRegistro", "#btnIngresar"].forEach((id) => $(id).addEventListener("click", () => { abrir(); $("#regErr1").textContent = "El registro estará disponible muy pronto."; $("#btnGoogle").disabled = true; }));
    return;
  }
  const auth = app.auth(), db = app.firestore();
  auth.languageCode = "es";

  function pintarCta() {
    const t = $("#regTexto"), b = $("#btnRegistro"), b2 = $("#btnIngresar");
    const linea = (titulo, texto) => { t.innerHTML = ""; const s1 = document.createElement("strong"); s1.textContent = titulo; const s2 = document.createElement("span"); s2.textContent = texto; t.append(s1, s2); };
    if (estado.admin) {
      linea("✦ Sesión de administrador", "Desde el panel subes productos, cambias precios y fijas el descuento para clientes.");
      b.textContent = "Ir al panel →"; b.dataset.modo = "panel"; b2.textContent = "Cerrar sesión"; b2.dataset.modo = "salir";
    } else if (estado.user && estado.perfil) {
      const d = estado.descuento;
      linea(`✦ Hola, ${estado.perfil.nombre.split(" ")[0]}`, d > 0 ? `Tienes ${d} % de descuento en tus pedidos: se aplica solo en tu carrito.` : "Tu cuenta está lista. Te avisaremos de nuestras próximas promociones.");
      b.textContent = "Mis datos"; b.dataset.modo = "completar"; b2.textContent = "Cerrar sesión"; b2.dataset.modo = "salir";
    } else if (estado.user) {
      linea("✦ Completa tu registro", "Solo falta tu nombre y tu WhatsApp para activar tus descuentos.");
      b.textContent = "Completar →"; b.dataset.modo = "completar"; b2.textContent = "Cerrar sesión"; b2.dataset.modo = "salir";
    } else {
      linea("✦ Regístrate y accede a descuentos", "Crea tu cuenta gratis con Google o con tu correo y recibe precios especiales. ¿Ya tienes cuenta? Ingresa con tu correo y contraseña.");
      b.textContent = "Registrarme →"; b.dataset.modo = "entrar"; b2.textContent = "Ya tengo cuenta · Ingresar"; b2.dataset.modo = "ingresar";
    }
    $("#navAdmin").hidden = !estado.admin;
    $("#navCuentaTxt").textContent = estado.user ? "Mi cuenta" : "Ingresar";
  }
  let modoIngresar = true;
  function paso1(ingresar) {
    modoIngresar = !!ingresar;
    $("#regPaso1").hidden = false; $("#regPaso2").hidden = true; $("#regErr1").textContent = "";
    $("#rcClave2Box").hidden = modoIngresar; $("#rcOlvido").hidden = !modoIngresar;
    $("#rcBtn").textContent = modoIngresar ? "INGRESAR" : "CREAR MI CUENTA";
    $("#rcClave").autocomplete = modoIngresar ? "current-password" : "new-password";
    $("#rcCorreo").placeholder = modoIngresar ? "Tu correo o usuario" : "tucorreo@gmail.com";
    $("#regTitulo").textContent = ingresar ? "INGRESA A TU CUENTA" : "CREA TU CUENTA";
    $("#regSub").innerHTML = ingresar ? "Entra con tu <strong>correo y contraseña</strong> o con tu cuenta de Google." : "Regístrate con Google o con tu correo para acceder a <strong>descuentos exclusivos</strong>.";
    $("#regCambio").innerHTML = ingresar ? '¿Aún no tienes cuenta? <a href="#" data-cambio="registro">Regístrate</a>' : '¿Ya tienes cuenta? <a href="#" data-cambio="ingresar">Ingresa</a>';
    abrir();
  }
  $("#regCambio").addEventListener("click", (e) => { const a = e.target.closest("[data-cambio]"); if (!a) return; e.preventDefault(); paso1(a.dataset.cambio === "ingresar"); });
  function mostrarPaso2() {
    $("#regPaso1").hidden = true; $("#regPaso2").hidden = false;
    $("#regNombre").value = (estado.perfil && estado.perfil.nombre) || (estado.user && estado.user.displayName) || "";
    $("#regTel").value = (estado.perfil && estado.perfil.telefono) || "";
    $("#regAcepta").checked = !!estado.perfil;
  }

  function accion(modo) {
    if (modo === "salir") { auth.signOut(); return; }
    if (modo === "panel") { location.href = "admin.html"; return; }
    $("#regErr2").textContent = "";
    if (modo === "completar") { mostrarPaso2(); abrir(); }
    else paso1(modo === "ingresar");
  }
  $("#btnRegistro").addEventListener("click", () => accion($("#btnRegistro").dataset.modo));
  $("#btnIngresar").addEventListener("click", () => accion($("#btnIngresar").dataset.modo));
  $("#navCuenta").addEventListener("click", (e) => { e.preventDefault(); if (estado.user) document.getElementById("registro").scrollIntoView({ behavior: "smooth", block: "center" }); else paso1(true); });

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

  // ---------- Correo (o usuario) y contraseña ----------
  const DOMINIO_ADMIN = "vyjconfecciones.app"; // el administrador entra con su usuario (ej. moises12)
  const MSG = {
    "auth/invalid-credential": "Correo/usuario o contraseña incorrectos.", "auth/wrong-password": "Correo/usuario o contraseña incorrectos.",
    "auth/user-not-found": "Correo/usuario o contraseña incorrectos.", "auth/invalid-email": "Escribe un correo válido.",
    "auth/email-already-in-use": "Ese correo ya tiene cuenta: usa «Ya tengo cuenta · Ingresar».",
    "auth/weak-password": "La contraseña es muy débil (mínimo 8 caracteres).", "auth/too-many-requests": "Demasiados intentos. Espera unos minutos.",
    "auth/network-request-failed": "Sin conexión. Inténtalo de nuevo.",
  };
  $("#regCorreo").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#regErr1"); err.textContent = "";
    if ($("#rcWeb").value) return; // trampa para bots
    let u = $("#rcCorreo").value.trim().toLowerCase();
    const clave = $("#rcClave").value;
    if (!u || !clave) { err.textContent = "Escribe tu correo y tu contraseña."; return; }
    if (!u.includes("@")) {
      if (!modoIngresar) { err.textContent = "Para crear tu cuenta escribe tu correo electrónico."; return; }
      u = `${u}@${DOMINIO_ADMIN}`;
    }
    if (!modoIngresar) {
      if (clave.length < 8 || !/[a-z]/i.test(clave) || !/[0-9]/.test(clave)) { err.textContent = "La contraseña debe tener al menos 8 caracteres, con letras y números."; return; }
      if (clave !== $("#rcClave2").value) { err.textContent = "Las contraseñas no coinciden."; return; }
    }
    $("#rcBtn").disabled = true;
    try {
      if (modoIngresar) await auth.signInWithEmailAndPassword(u, clave);
      else await auth.createUserWithEmailAndPassword(u, clave);
      $("#rcClave").value = ""; $("#rcClave2").value = "";
    } catch (e2) { err.textContent = MSG[e2.code] || "No se pudo completar. Inténtalo de nuevo."; }
    finally { $("#rcBtn").disabled = false; }
  });
  $("#rcOlvido").addEventListener("click", async (e) => {
    e.preventDefault();
    const err = $("#regErr1"), u = $("#rcCorreo").value.trim().toLowerCase();
    if (!u.includes("@") || u.endsWith("@" + DOMINIO_ADMIN)) { err.textContent = "Escribe arriba el correo con el que te registraste."; return; }
    try { await auth.sendPasswordResetEmail(u); } catch (e2) { /* misma respuesta exista o no la cuenta */ }
    err.textContent = "Si ese correo tiene cuenta, te llegó un enlace para crear una nueva contraseña (revisa también no deseado).";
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
      const abierto = $("#regOverlay").classList.contains("activo");
      if (!estado.perfil && !a) { mostrarPaso2(); abrir(); }
      else if (abierto && !$("#regPaso1").hidden) { cerrar(); if (typeof mostrarToast === "function") mostrarToast(`✓ BIENVENIDO DE NUEVO${estado.perfil ? ", " + estado.perfil.nombre.split(" ")[0].toUpperCase() : ""}`); }
    }
    pintarCta(); refrescarCarrito();
  });
  pintarCta();
})();
