// Conexión única con Firebase + protección contra bots (App Check con reCAPTCHA Enterprise, invisible).
// Si la clave de App Check está vacía, todo funciona igual (solo sin esa capa extra).
window.vyjApp = function () {
  if (!window.firebase || !window.VYJ_FIREBASE || !window.VYJ_FIREBASE.projectId) return null;
  if (window.__vyjApp) return window.__vyjApp;
  const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(window.VYJ_FIREBASE);
  try {
    if (window.VYJ_APPCHECK && firebase.appCheck) {
      firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(window.VYJ_APPCHECK), true);
    }
  } catch (e) { /* sin App Check el sitio sigue funcionando */ }
  window.__vyjApp = app;
  return app;
};
