/* ==========================================================
   Point d'entrée : lance tous les modules enregistrés, dans l'ordre
   de chargement des fichiers (voir la fin de index.html).
   ========================================================== */
window.App.start();

// polices et images chargées : les positions des déclencheurs sont recalculées
if (window.ScrollTrigger) window.addEventListener("load", () => window.ScrollTrigger.refresh());
