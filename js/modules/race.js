/* ==========================================================
   Module race — « La course » : Paris → Marseille, 775 km, trois voies.
   Animations actives : la scène est épinglée et le défilement pilote la course
   (GSAP ScrollTrigger, scrub). Avion, voiture et train partent ensemble, à la même
   allure : chaque traînée s'allonge, chaque compteur monte jusqu'à son total.
   Puis le verdict arrive et la bande des 69 % se remplit.
   Mode doux (App.gentle) : pas d'épinglage, les véhicules restent à l'arrivée ;
   seules les traînées s'allongent et les compteurs montent.
   Sans GSAP : la course est déjà finie (--p et --t valent 1 en CSS).
   ========================================================== */
App.register("race", () => {
  "use strict";

  const race = App.js("race");
  if (!race || !(App.animate || App.gentle)) return;

  const { gsap, ScrollTrigger } = window;
  const lanes = App.jsAll("lane", race).map((lane) => ({
    lane,
    kg: Number(lane.dataset.kg),
    value: App.js("lane-kg", lane),
  }));
  const outro = App.js("race-outro", race);
  const segments = App.jsAll("race-seg", race);
  const hint = App.js("race-hint", race);
  const head = race.querySelector(".race__head");
  const ends = race.querySelector(".race__ends");
  const kgText = (kg) => App.formatNumber(kg, kg < 10 ? 1 : 0);

  const progress = { p: 0 };
  const render = () => {
    lanes.forEach(({ lane, kg, value }) => {
      lane.style.setProperty("--t", progress.p);
      if (App.animate) lane.style.setProperty("--p", progress.p);
      value.textContent = kgText(kg * progress.p);
    });
  };
  render();
  gsap.set(outro, { autoAlpha: 0, y: App.animate ? 30 : 0 });
  gsap.set(segments, { scaleX: 0, transformOrigin: "0 50%" });

  const timeline = gsap.timeline({ paused: true })
    .to(hint, { autoAlpha: 0, duration: 0.3 }, 0)
    .to(progress, { p: 1, duration: 3, ease: App.animate ? "none" : "power2.out", onUpdate: render }, 0)
    .to(App.animate ? [head, ends] : [], { autoAlpha: 0, y: -40, duration: 0.5, ease: "power2.in" })
    .to(outro, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" })
    .to(segments, { scaleX: 1, duration: 0.7, stagger: 0.12, ease: "power2.out" }, "-=0.4");

  if (App.animate) {
    // le défilement tient le volant : 1,6 écran de défilement pour tout le trajet
    ScrollTrigger.create({ trigger: race, start: "top top", end: "+=160%", pin: true, scrub: 0.6, animation: timeline, refreshPriority: 1 });
    // les déclencheurs créés avant l'épinglage (écrans suivants) doivent tenir compte de sa longueur
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    window.addEventListener("load", () => ScrollTrigger.refresh());
  } else {
    ScrollTrigger.create({ trigger: race, start: "top 55%", once: true, onEnter: () => timeline.play() });
  }
});
