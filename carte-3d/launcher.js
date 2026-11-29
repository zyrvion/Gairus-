/* ZYRVION — bouton « Carte 3D en direct » sur les pages carte de l'administration. */
(function () {
  var PAGES = ["/admin/earth", "/admin/enrolement"];
  var id = "z3d-launch";
  function sync() {
    var on = PAGES.indexOf(location.pathname.replace(/\/$/, "")) !== -1;
    var b = document.getElementById(id);
    if (on && !b) {
      b = document.createElement("a");
      b.id = id;
      b.href = "/carte-3d/index.html";
      b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 3 7l9 5 9-5-9-5z"/><path d="m3 17 9 5 9-5"/><path d="m3 12 9 5 9-5"/></svg><span>Carte 3D en direct</span>';
      b.setAttribute("style", "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147483000;display:flex;align-items:center;gap:8px;padding:11px 18px;border-radius:999px;background:#d4af37;color:#0b0f17;font:700 14px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.45)");
      document.body.appendChild(b);
    } else if (!on && b) b.remove();
  }
  ["pushState", "replaceState"].forEach(function (k) {
    var o = history[k];
    history[k] = function () { var r = o.apply(this, arguments); setTimeout(sync, 0); return r; };
  });
  window.addEventListener("popstate", sync);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync); else sync();
  setInterval(sync, 1500);
})();
