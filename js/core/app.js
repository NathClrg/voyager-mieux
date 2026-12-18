/* ==========================================================
   App — espace de noms unique et utilitaires partagés.
   Conventions :
   - le JS cible le DOM par l'attribut data-js, jamais par les classes CSS ;
   - chaque fonctionnalité est un module enregistré avec App.register() ;
   - les modules sont lancés par main.js, dans l'ordre d'enregistrement.
   ========================================================== */
window.App = (function () {
  "use strict";

  const root = document.documentElement;
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);
  const motion = root.classList.contains("is-motion");

  if (hasGsap) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  /** Premier élément portant le hook data-js donné. */
  const js = (name, context = document) => context.querySelector(`[data-js~="${name}"]`);

  /** Tous les éléments portant le hook data-js donné. */
  const jsAll = (name, context = document) => [...context.querySelectorAll(`[data-js~="${name}"]`)];

  /** Nombre au format français. */
  const formatNumber = (value, decimals = 0) =>
    value.toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const modules = [];

  return {
    /** true si GSAP est chargé et que les animations sont autorisées. */
    animate: hasGsap && motion,
    /**
     * true si GSAP est chargé mais que le visiteur (ou son système) réduit les animations :
     * GSAP joue alors une version douce (fondus, compteurs, barres qui se remplissent),
     * sans déplacement ni épinglage.
     */
    gentle: hasGsap && !motion,
    hasGsap,
    motion,
    js,
    jsAll,
    formatNumber,
    /** Délai (s) avant le démarrage du héros ; fixé par le module intro. */
    introDelay: 0,

    register(name, init) {
      modules.push({ name, init });
    },

    start() {
      modules.forEach(({ name, init }) => {
        try {
          init();
        } catch (error) {
          // un module en erreur ne doit pas bloquer les autres
          console.error(`[App] module « ${name} » :`, error);
        }
      });
    },
  };
})();
