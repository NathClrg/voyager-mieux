/* ==========================================================
   Préférence d'animation — chargé dans le <head>, avant l'affichage.
   Ordre de priorité :
   1. choix mémorisé du visiteur (bouton « Animations ») ;
   2. réglage système « réduire les animations ».
   Pose sur <html> : .is-motion (animations actives) et .is-intro.
   ========================================================== */
(function () {
  "use strict";

  var stored = null;
  try {
    stored = window.localStorage.getItem("motion");
  } catch (error) {
    // stockage indisponible (navigation privée) : on suit le système
  }

  var systemReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var motionOn = stored ? stored === "on" : !systemReduce;

  if (motionOn) {
    document.documentElement.classList.add("is-motion", "is-intro");
  }
})();
