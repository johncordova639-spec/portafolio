// ============================================================
//  V y J Confecciones · Panel del administrador
//  Entra con usuario y contraseña (Firebase Auth). Solo las cuentas que están en
//  la lista "admins" de la base de datos pueden guardar: lo deciden las reglas del servidor.
//  Las fotos se achican en el navegador (máx. 900 px, JPG) y se guardan con el producto.
// ============================================================
(function () {
  const $ = (s) => document.querySelector(s);
  const DOMINIO = "vyjconfecciones.app"; // el usuario "admin" entra como admin@vyjconfecciones.app
  const MAX_FOTO = 700 * 1024;           // tamaño máximo de la foto ya comprimida (la base admite ~1 MB por producto)

  function toast(msg, mal) {
    const t = $("#toast"); t.textContent = msg; t.style.borderColor = mal ? "rgba(229,72,77,.6)" : "";
    t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 3000);
  }
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  if (!window.firebase || !window.VYJ_FIREBASE || !window.VYJ_FIREBASE.projectId) {
    $("#lErr").textContent = "La base de datos aún no está conectada (falta firebase-config.js).";
    $("#lBtn").disabled = true;
    return;
  }
  const app = window.vyjApp();
  const auth = app.auth(), db = app.firestore();
  let editando = null, fotoData = null, cancelar = null, cache = [], cancelarClientes = null;
  // Fotos con modelo: valor nuevo (data URL), null = borrar, undefined = sin cambios
  let modelos = { mujer: undefined, hombre: undefined };

  /* ---------- Sesión ---------- */
  $("#formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const u = $("#lUsuario").value.trim().toLowerCase();
    const email = u.includes("@") ? u : `${u}@${DOMINIO}`;
    $("#lErr").textContent = ""; $("#lBtn").disabled = true;
    try { await auth.signInWithEmailAndPassword(email, $("#lClave").value); }
    catch (err) {
      $("#lErr").textContent = /too-many/.test(err.code) ? "Demasiados intentos. Espera unos minutos." : "Usuario o contraseña incorrectos.";
    } finally { $("#lBtn").disabled = false; $("#lClave").value = ""; }
  });
  $("#salir").addEventListener("click", () => auth.signOut());

  auth.onAuthStateChanged(async (user) => {
    if (cancelar) { cancelar(); cancelar = null; }
    if (cancelarClientes) { cancelarClientes(); cancelarClientes = null; }
    if (!user) { $("#vistaLogin").hidden = false; $("#vistaPanel").hidden = true; $("#salir").hidden = true; $("#quien").textContent = ""; return; }
    const esAdmin = await db.doc("admins/" + user.uid).get().then((d) => d.exists, () => false);
    if (!esAdmin) { $("#lErr").textContent = "Esta cuenta no es administradora de la tienda."; await auth.signOut(); return; }
    $("#vistaLogin").hidden = true; $("#vistaPanel").hidden = false; $("#salir").hidden = false;
    $("#quien").textContent = (user.email || "").split("@")[0];
    nuevo();
    cancelar = db.collection("productos").onSnapshot((snap) => {
      cache = snap.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort((a, b) => (a.orden || 0) - (b.orden || 0));
      pintarLista();
    }, () => toast("No se pudo leer la lista de productos.", true));
    db.doc("config/tienda").get().then((d) => { $("#dPct").value = (d.exists && d.data().descuentoRegistrados) || 0; }, () => {});
    cancelarClientes = db.collection("clientes").orderBy("creado", "desc").limit(300).onSnapshot((snap) => {
      $("#cTotal").textContent = `(${snap.size})`;
      $("#cLista").innerHTML = snap.docs.map((d) => { const c = d.data(); const f = c.creado && c.creado.toDate ? c.creado.toDate().toLocaleDateString("es-EC") : "";
        const tel = String(c.telefono || "").replace(/[^0-9+]/g, ""); const wa = tel.startsWith("0") ? "593" + tel.slice(1) : tel.replace("+", "");
        return `<tr><td>${esc(c.nombre)}</td><td><a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${esc(c.telefono)}</a></td><td>${esc(c.email)}</td><td>${esc(f)}</td></tr>`; }).join("") || '<tr><td colspan="4" class="sub">Aún no hay clientes registrados.</td></tr>';
    }, () => {});
  });
  $("#formDesc").addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = Math.round(Number($("#dPct").value));
    if (!(v >= 0 && v <= 50)) { toast("El descuento debe estar entre 0 y 50 %.", true); return; }
    try { await db.doc("config/tienda").set({ descuentoRegistrados: v }); toast(v ? `Descuento de ${v} % guardado ✔` : "Descuento desactivado."); }
    catch (err) { toast("No se pudo guardar el descuento.", true); }
  });

  /* ---------- Lista ---------- */
  function pintarLista() {
    const l = $("#lista");
    if (!cache.length) { l.innerHTML = '<p class="sub">Aún no hay productos. Sube el primero arriba.</p>'; return; }
    l.innerHTML = cache.map((p) => `<div class="item${p.activo === false ? " oculto" : ""}" data-id="${esc(p.id)}">
      <img src="${esc(/^(data:image\/|img\/)/.test(p.img || "") ? p.img : "img/prenda1.png")}" alt=""/>
      <div><strong>${esc(p.nombre)}</strong><span>$${Number(p.precio || 0).toFixed(2)}</span>${p.activo === false ? "<em>Oculto</em>" : ""}</div></div>`).join("");
  }
  $("#lista").addEventListener("click", (e) => {
    const it = e.target.closest(".item"); if (!it) return;
    const p = cache.find((x) => x.id === it.dataset.id); if (p) editar(p);
  });

  /* ---------- Formulario ---------- */
  function filaColor(hex, nombre) {
    const f = document.createElement("div"); f.className = "color-fila";
    f.innerHTML = `<input type="color" value="${esc(hex || "#1a1a1a")}"/><input placeholder="Nombre del color (ej. Negro)" maxlength="20" value="${esc(nombre || "")}"/><button type="button" aria-label="Quitar color">✕</button>`;
    f.querySelector("button").addEventListener("click", () => f.remove());
    $("#fColores").appendChild(f);
  }
  $("#fAddColor").addEventListener("click", () => { if ($("#fColores").children.length < 6) filaColor("#1a1a1a", ""); });

  function ponerFoto(src) {
    fotoData = src || null;
    $("#fPrev").hidden = !src; if (src) $("#fPrev").src = src;
    $("#fotoTxt").hidden = !!src;
  }
  function nuevo() {
    editando = null; $("#formProd").reset(); $("#fTallas").value = "S, M, L, XL, XXL"; $("#fActivo").checked = true;
    $("#fColores").innerHTML = ""; filaColor("#1a1a1a", "Negro");
    ponerFoto(null); limpiarModelos(); $("#fTitulo").textContent = "Nuevo producto"; $("#fBorrar").hidden = true; $("#fNuevo").hidden = true; $("#fErr").textContent = "";
  }
  function editar(p) {
    editando = p.id;
    $("#fNombre").value = p.nombre || ""; $("#fPrecio").value = p.precio != null ? p.precio : "";
    $("#fCat").value = p.cat || "HOODIE"; $("#fDesc").value = p.desc || ""; $("#fTallas").value = (p.tallas || ["S", "M", "L", "XL", "XXL"]).join(", ");
    $("#fActivo").checked = p.activo !== false;
    $("#fColores").innerHTML = ""; (p.colores || []).forEach((c, i) => filaColor(c, (p.coloresNombres || [])[i]));
    ponerFoto(p.img || null);
    limpiarModelos(); cargarModelos(p.id);
    $("#fTitulo").textContent = "Editar: " + (p.nombre || ""); $("#fBorrar").hidden = false; $("#fNuevo").hidden = false; $("#fErr").textContent = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  $("#fNuevo").addEventListener("click", nuevo);

  // Achica la foto en el navegador: lado mayor 900 px, JPG; baja la calidad hasta que pese menos de MAX_FOTO.
  $("#fFoto").addEventListener("change", async () => {
    const f = $("#fFoto").files[0]; if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast("Solo fotos JPG, PNG o WEBP.", true); return; }
    if (f.size > 15 * 1024 * 1024) { toast("La foto es muy pesada (máx. 15 MB).", true); return; }
    try {
      const bmp = await createImageBitmap(f);
      let lado = 900, q = 0.82, out = "";
      for (let i = 0; i < 6; i++) {
        const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        const g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
        out = c.toDataURL("image/jpeg", q);
        if (out.length * 0.75 <= MAX_FOTO) break;
        q -= 0.12; if (q < 0.5) { lado -= 150; q = 0.75; }
      }
      if (out.length * 0.75 > MAX_FOTO) { toast("No se pudo achicar la foto lo suficiente. Prueba con otra.", true); return; }
      ponerFoto(out);
    } catch (e) { toast("No se pudo leer esa foto.", true); }
  });

  /* ---------- Fotos con modelo: se les quita el fondo en el navegador (MediaPipe, gratis) ---------- */
  const MAX_MODELO = 650 * 1024;
  function zona(g) { return document.querySelector(`.modelo-zona[data-genero="${g}"]`); }
  function pintarModelo(g, src) {
    const z = zona(g), im = z.querySelector("img");
    im.hidden = !src; if (src) im.src = src; else im.removeAttribute("src");
    z.querySelector("span").hidden = !!src; z.querySelector(".m-quitar").hidden = !src;
  }
  function limpiarModelos() { modelos = { mujer: undefined, hombre: undefined }; pintarModelo("mujer", null); pintarModelo("hombre", null); $("#mEstado").textContent = ""; }
  function cargarModelos(id) {
    ["mujer", "hombre"].forEach((g) => db.doc(`modelos/${id}_${g}`).get().then((d) => { if (editando === id && modelos[g] === undefined && d.exists) pintarModelo(g, d.data().img); }, () => {}));
  }
  let segmentador = null;
  async function obtenerSegmentador() {
    if (segmentador) return segmentador;
    const V = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
    const mp = await import(V + "/vision_bundle.mjs");
    const fs = await mp.FilesetResolver.forVisionTasks(V + "/wasm");
    segmentador = await mp.ImageSegmenter.createFromOptions(fs, {
      baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite" },
      runningMode: "IMAGE", outputConfidenceMasks: true, outputCategoryMask: false,
    });
    return segmentador;
  }
  async function quitarFondo(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext("2d"); g.drawImage(bmp, 0, 0, c.width, c.height);
    let conFondo = false;
    try {
      const seg = await obtenerSegmentador();
      const r = seg.segment(c);
      const m = r.confidenceMasks[0]; // fondo
      const f = m.getAsFloat32Array(), mw = m.width, mh = m.height;
      const mc = document.createElement("canvas"); mc.width = mw; mc.height = mh;
      const id = mc.getContext("2d").createImageData(mw, mh);
      for (let i = 0; i < f.length; i++) { const a = Math.max(0, Math.min(1, (0.85 - f[i]) / 0.5)); id.data[i * 4 + 3] = Math.round(a * 255); }
      mc.getContext("2d").putImageData(id, 0, 0);
      r.close && r.close();
      g.save(); g.globalCompositeOperation = "destination-in"; g.filter = "blur(1px)"; g.drawImage(mc, 0, 0, c.width, c.height); g.restore();
    } catch (e) { console.warn(e); conFondo = true; }
    // Recorta al contorno de la persona
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    if (!conFondo) {
      const px = g.getImageData(0, 0, c.width, c.height).data;
      for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (px[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (conFondo || x1 <= x0) { x0 = 0; y0 = 0; x1 = c.width - 1; y1 = c.height - 1; }
    const pad = 12; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(c.width - 1, x1 + pad); y1 = Math.min(c.height - 1, y1 + pad);
    let alto = Math.min(1100, y1 - y0 + 1), out = "";
    for (let t = 0; t < 6; t++) {
      const esc = alto / (y1 - y0 + 1);
      const o = document.createElement("canvas"); o.width = Math.round((x1 - x0 + 1) * esc); o.height = Math.round(alto);
      o.getContext("2d").drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, o.width, o.height);
      out = o.toDataURL("image/webp", 0.82);
      if (!/^data:image\/webp/.test(out)) out = o.toDataURL("image/png");
      if (out.length * 0.75 <= MAX_MODELO) break;
      alto = Math.round(alto * 0.82);
    }
    if (out.length * 0.75 > MAX_MODELO) throw new Error("grande");
    return { url: out, conFondo };
  }
  document.querySelectorAll(".modelo-zona").forEach((z) => {
    const g = z.dataset.genero, inp = z.querySelector("input");
    inp.addEventListener("change", async () => {
      const f = inp.files[0]; inp.value = ""; if (!f) return;
      if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 20 * 1024 * 1024) { toast("Usa una foto JPG, PNG o WEBP de hasta 20 MB.", true); return; }
      z.classList.add("procesando"); $("#mEstado").textContent = "Quitando el fondo… (la primera vez tarda unos segundos)";
      try {
        const r = await quitarFondo(f);
        modelos[g] = r.url; pintarModelo(g, r.url);
        $("#mEstado").textContent = r.conFondo ? "No se pudo quitar el fondo en este navegador: se guardará la foto tal cual." : "✔ Fondo quitado. Guarda el producto para publicarla.";
      } catch (e) { toast("No se pudo procesar esa foto. Prueba con otra más pequeña.", true); $("#mEstado").textContent = ""; }
      finally { z.classList.remove("procesando"); }
    });
    z.querySelector(".m-quitar").addEventListener("click", (e) => { e.stopPropagation(); modelos[g] = null; pintarModelo(g, null); });
  });

  $("#formProd").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#fErr"); err.textContent = "";
    const nombre = $("#fNombre").value.trim(), precio = Math.round(parseFloat($("#fPrecio").value) * 100) / 100;
    if (!nombre) { err.textContent = "Escribe el nombre."; return; }
    if (!(precio >= 0 && precio <= 9999)) { err.textContent = "Escribe un precio válido."; return; }
    if (!fotoData) { err.textContent = "Elige una foto del producto."; return; }
    const tallas = $("#fTallas").value.split(/[,;]+/).map((t) => t.trim().toUpperCase().slice(0, 6)).filter(Boolean).slice(0, 10);
    const filas = [...$("#fColores").children];
    const datos = {
      nombre: nombre.slice(0, 60), precio, cat: $("#fCat").value, desc: $("#fDesc").value.trim().slice(0, 400),
      tallas: tallas.length ? tallas : ["S", "M", "L", "XL", "XXL"],
      colores: filas.map((f) => f.querySelector("input[type=color]").value.toLowerCase()).slice(0, 6),
      coloresNombres: filas.map((f) => f.querySelectorAll("input")[1].value.trim().slice(0, 20)).slice(0, 6),
      img: fotoData, activo: $("#fActivo").checked,
      actualizado: firebase.firestore.FieldValue.serverTimestamp(),
    };
    $("#fGuardar").disabled = true;
    try {
      let id = editando;
      if (editando) await db.collection("productos").doc(editando).update(datos);
      else { datos.orden = Date.now(); id = (await db.collection("productos").add(datos)).id; }
      for (const g of ["mujer", "hombre"]) {
        if (modelos[g] === undefined) continue;
        const ref = db.doc(`modelos/${id}_${g}`);
        if (modelos[g] === null) await ref.delete(); else await ref.set({ img: modelos[g] });
      }
      toast(editando ? "Producto actualizado ✔" : "Producto subido a la tienda ✔");
      nuevo();
    } catch (e2) {
      err.textContent = /permission/i.test(String(e2.code || e2.message)) ? "No tienes permiso para guardar (¿cuenta de administrador?)." : "No se pudo guardar. Revisa tu conexión.";
    } finally { $("#fGuardar").disabled = false; }
  });

  $("#fBorrar").addEventListener("click", async () => {
    if (!editando) return;
    const p = cache.find((x) => x.id === editando);
    if (!confirm(`¿Eliminar "${p ? p.nombre : "este producto"}" de la tienda? No se puede deshacer.`)) return;
    try {
      await db.collection("productos").doc(editando).delete();
      await Promise.all(["mujer", "hombre"].map((g) => db.doc(`modelos/${editando}_${g}`).delete().catch(() => {})));
      toast("Producto eliminado."); nuevo();
    }
    catch (e) { toast("No se pudo eliminar.", true); }
  });
})();
