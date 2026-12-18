/* ==========================================================
   D3 : outils communs aux graphiques (d3.js v7).
   - App.chartTip : info-bulle au survol (bulle blanche, contour noir,
     ombre pleine : le style des bulles du site). Elle suit le pointeur,
     reste dans l'écran, et ne remplace jamais le texte : chaque graphique
     garde son équivalent pour les lecteurs d'écran.
   - App.chartDuration : durée des transitions D3 (0 si animations coupées).
   ========================================================== */
(function (App) {
  "use strict";

  let tip = null;

  function element() {
    if (tip) return tip;
    tip = document.createElement("div");
    tip.className = "chart-tip";
    tip.setAttribute("aria-hidden", "true");
    document.body.appendChild(tip);
    return tip;
  }

  App.chartTip = {
    /** Affiche `html` près du pointeur. */
    show(event, html) {
      const box = element();
      box.innerHTML = html;
      box.classList.add("is-visible");
      App.chartTip.move(event);
    },
    move(event) {
      if (!tip) return;
      const pad = 14;
      const { innerWidth: w, innerHeight: h } = window;
      const r = tip.getBoundingClientRect();
      let x = event.clientX + pad;
      let y = event.clientY - r.height - pad;
      if (x + r.width > w - 8) x = event.clientX - r.width - pad;
      if (y < 8) y = event.clientY + pad;
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.min(y, h - r.height - 8))}px)`;
    },
    hide() { if (tip) tip.classList.remove("is-visible"); },
  };

  App.chartDuration = (ms) => (App.animate ? ms : 0);

  // sur écran tactile, un doigt ne « quitte » jamais la barre : l'info-bulle se ferme dès qu'on défile
  window.addEventListener("scroll", () => App.chartTip.hide(), { passive: true });
})(window.App);
