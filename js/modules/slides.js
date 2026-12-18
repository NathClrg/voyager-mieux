/* ==========================================================
   Module slides — entrée de chaque diapositive (GSAP + ScrollTrigger).
   - [data-js~="reveal"] : le contenu monte et apparaît, l'un après l'autre ;
   - [data-js~="count"]  : le grand chiffre défile de 0 à sa valeur ;
   - [data-js~="split-seg"], [data-js~="grow"] : les barres se remplissent ;
   - [data-js~="move"]   : les gestes finaux arrivent ligne par ligne.
   Boussole Lottie de la couverture lancée ici.
   Animations réduites (App.gentle) : fondus, compteurs et barres seulement, rien ne se déplace.
   ========================================================== */
App.register("slides", () => {
  "use strict";

  // boussole (Lottie n° 2), figée au nord si les animations sont coupées
  if (window.lottie) {
    const compass = window.lottie.loadAnimation({
      container: App.js("lottie-compass"),
      renderer: "svg",
      loop: true,
      autoplay: App.animate,
      path: "assets/lottie/compass.json", // construite dans EffectCraft (tools/build-lottie.ps1)
    });
    if (!App.animate) compass.addEventListener("DOMLoaded", () => compass.goToAndStop(100, true));
  }

  if (!App.animate && !App.gentle) return;

  const { gsap } = window;
  const lift = App.animate ? 40 : 0; // en mode doux : fondu sur place

  App.jsAll("slide").slice(1).forEach((slide) => {
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: slide, start: "top 60%", toggleActions: "play none none reverse" },
    });

    timeline.from(App.jsAll("reveal", slide), {
      y: lift, opacity: 0, duration: 0.8, stagger: 0.12, ease: "power3.out",
    });

    App.jsAll("count", slide).forEach((element) => {
      const state = { value: 0 };
      const target = Number(element.dataset.count);
      timeline.to(state, {
        value: target, duration: 1.4, ease: "power2.out",
        onUpdate: () => { element.textContent = Math.round(state.value); },
      }, 0);
    });

    const bars = [...App.jsAll("split-seg", slide), ...App.jsAll("grow", slide)];
    if (bars.length) timeline.from(bars, { scaleX: 0, duration: 0.8, stagger: 0.1, ease: "power2.out" }, 0.5);

    const moves = App.jsAll("move", slide);
    if (moves.length) timeline.from(moves, { xPercent: App.animate ? -15 : 0, opacity: 0, duration: 0.7, stagger: 0.15, ease: "power3.out" }, 0);
  });

  // couverture : le titre arrive dès le chargement
  gsap.from(App.jsAll("reveal", App.js("slide")), { y: lift ? 50 : 0, opacity: 0, duration: 1, stagger: 0.15, ease: "power3.out", delay: 0.2 });
});
