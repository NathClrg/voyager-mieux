/* ==========================================================
   Module motion-toggle — bouton « Animations ».
   Permet d'arrêter toute animation (WCAG 2.2.2 « Mettre en pause,
   arrêter, masquer »). Le choix est mémorisé, puis la page est rechargée.
   ========================================================== */
App.register("motion-toggle", () => {
  "use strict";

  const button = App.js("motion-toggle");
  button.setAttribute("aria-pressed", String(App.animate));

  button.addEventListener("click", () => {
    try {
      window.localStorage.setItem("motion", App.animate ? "off" : "on");
    } catch (error) {
      // stockage indisponible : le choix ne durera que le temps du rechargement
    }
    window.location.reload();
  });
});
