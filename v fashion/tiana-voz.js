// ============================================================
//  Tiana · asesora de estilo con voz (gratis: usa la voz del propio navegador)
//  En cada prenda del probador dice, con voz amable, cómo le quedaría al cliente,
//  qué corte (talla) elegir según cómo le gusta que le quede y con qué combinarla.
// ============================================================
(function () {
  const $ = (s) => document.getElementById(s);
  if (!$("tianaDice")) return;
  let vozOn = false, corte = "normal", genero = "mujer", voz = null, ultimo = "";
  // Cortes de cabello en tendencia 2026 (revisados en revistas de moda y belleza: Trendencias, ¡Hola!, Marie Claire,
  // Primor, YouCam, Canal 26). Se eligen según el estilo del outfit. Actualizar cada temporada.
  const PELO = {
    hombre: {
      oscuro: ["un mullet moderno, con capas y más largo en la nuca", "un short shag desenfadado, con textura arriba"],
      claro: ["un corte old money: pulido, con raya de lado y algo de largo arriba", "una raya de lado clásica y prolija"],
      calido: ["un corte con flow, a media melena y con movimiento natural", "un mullet suave, más noventero"],
      medio: ["un crop texturizado tipo french crop", "un low taper con textura arriba"],
    },
    mujer: {
      oscuro: ["un shag midi con capas y flequillo cortina, al estilo wolf cut", "un mullet con capas desfiladas, muy rockero"],
      claro: ["un lob estructurado, a la altura de los hombros", "un bob pulido, de líneas limpias"],
      calido: ["un bixie, entre pixie y bob, con mucho movimiento", "capas fluidas con flequillo cortina"],
      medio: ["capas fluidas con flequillo cortina", "un clavicut, la media melena a la altura de la clavícula"],
    },
  };
  const hablar = "speechSynthesis" in window;

  function elegirVoz() {
    if (!hablar) return null;
    const vs = speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang));
    const pref = (re) => vs.find((v) => re.test(v.name + " " + v.lang));
    return pref(/es-(EC|CO|MX|US|419)/i) && pref(/(female|mujer|paulina|sabina|dalia|helena|elvira|google español de estados unidos|Microsoft (Dalia|Paloma|Elvira|Salome))/i)
      || pref(/(female|mujer|paulina|sabina|dalia|helena|elvira|paloma|salome|google español)/i) || pref(/es-(EC|CO|MX|US|419)/i) || vs[0] || null;
  }
  if (hablar) { voz = elegirVoz(); speechSynthesis.onvoiceschanged = () => { voz = elegirVoz(); }; }
  if (!hablar) { $("tianaVoz").textContent = "Voz no disponible"; $("tianaVoz").disabled = true; }

  function decir(t) {
    $("tianaDice").textContent = t;
    if (!vozOn || !hablar) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t.replace(/[✦·—]/g, ","));
    u.lang = (voz && voz.lang) || "es-ES"; if (voz) u.voice = voz;
    u.rate = 0.98; u.pitch = 1.08; u.volume = 1;
    speechSynthesis.speak(u);
  }

  const al = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function tono(hex) {
    const h = String(hex || "#1a1a1a").replace("#", ""); const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    const luz = (r * 299 + g * 587 + b * 114) / 1000;
    if (luz < 60) return "oscuro"; if (luz > 200) return "claro";
    if (r > g + 40 && r > b + 40) return "calido"; return "medio";
  }
  function opinar(p, conCara) {
    if (!p) return;
    const cat = String(p.cat || "").toUpperCase();
    const amplia = /HOODIE|SWEAT|BUZO|CHAQUETA/.test(cat);
    const nombre = String(p.nombre || "esta prenda").split("—")[0].trim();
    const t = tono((p.colores || [])[0]);
    const inicio = conCara ? al(["¡Te queda increíble!", "¡Mírate, se te ve genial!", "¡Ese look es totalmente tuyo!"]) : al(["¡Buena elección!", "Me encanta esta prenda.", "Esta es de mis favoritas."]);
    let talla;
    if (corte === "oversize") talla = amplia ? "Para el corte oversize que te gusta, pide tu talla de siempre: ya viene holgada, con hombros caídos." : "Para que te quede oversize, pide una talla más de la que usas normalmente.";
    else if (corte === "ajustado") talla = amplia ? "Como te gusta ajustado, te recomiendo una talla menos: este modelo viene amplio." : "Para un corte ajustado, quédate con tu talla de siempre.";
    else talla = amplia ? "Con tu talla de siempre te queda relajado, cómodo y con buena caída." : "Tu talla de siempre te da un corte regular, ni muy pegado ni muy suelto.";
    const combina = {
      oscuro: amplia ? "Combínalo con un pantalón ancho o un cargo, y zapatillas blancas para dar contraste." : "Úsala con pantalón ancho negro, una correa con detalles y botas, estilo streetwear.",
      claro: "Queda muy elegante con pantalón beige o crema de pinzas y zapatillas blancas.",
      calido: "Combínalo con negro o con jean oscuro, para que el color sea el protagonista.",
      medio: "Va perfecto con jean recto azul y zapatillas blancas o negras.",
    }[t];
    const pelo = al(PELO[genero][t]);
    const frase = `${inicio} ${nombre}. ${talla} ${combina} Y con este outfit te quedaría genial ${pelo}.`;
    if (frase === ultimo) return; ultimo = frase;
    decir(frase);
  }
  window.tianaOpina = opinar;

  $("tianaVoz").addEventListener("click", () => {
    vozOn = !vozOn;
    $("tianaVoz").setAttribute("aria-pressed", String(vozOn));
    $("tianaVoz").textContent = vozOn ? "🔊 Voz activada" : "🔈 Activar voz";
    if (!vozOn && hablar) speechSynthesis.cancel();
    if (vozOn) { ultimo = ""; decir("¡Hola! Soy Tiana. Desliza por el pasillo y te digo cómo te queda cada prenda."); setTimeout(() => { ultimo = ""; opinar(window.probadorActual && window.probadorActual(), false); }, 4500); }
  });
  document.querySelectorAll(".tiana-cortes [data-corte]").forEach((b) => b.addEventListener("click", () => {
    corte = b.dataset.corte;
    document.querySelectorAll(".tiana-cortes [data-corte]").forEach((x) => x.classList.toggle("activo", x === b));
    ultimo = ""; opinar(window.probadorActual && window.probadorActual(), false);
  }));
  document.querySelectorAll(".tiana-cortes [data-genero]").forEach((b) => b.addEventListener("click", () => {
    genero = b.dataset.genero;
    if (window.probadorGenero) window.probadorGenero(genero);
    document.querySelectorAll(".tiana-cortes [data-genero]").forEach((x) => x.classList.toggle("activo", x === b));
    ultimo = ""; opinar(window.probadorActual && window.probadorActual(), false);
  }));
  // Primera opinión (en texto) al cargar
  setTimeout(() => opinar(window.probadorActual && window.probadorActual(), false), 300);
})();
