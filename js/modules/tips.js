/* ==========================================================
   Module tips — la liste de Léa : cinq cartes postales distribuées
   comme une main de cartes (GSAP), puis cochées une à une.
   Mode doux (App.gentle) : simple fondu, puis les coches.
   ========================================================== */
App.register("tips", () => {
  "use strict";

  const list = App.js("tips");
  if (!list || !(App.animate || App.gentle)) return;

  const { gsap } = window;
  const cards = App.jsAll("tip", list);
  const checks = App.jsAll("tip-check", list);
  const timeline = gsap.timeline({ scrollTrigger: { trigger: list, start: "top 78%", toggleActions: "play none none reverse" } });

  if (App.animate) {
    timeline.from(cards, {
      y: 220, x: (i) => (2 - i) * 70, rotation: (i) => [-16, 11, -7, 13, -10][i], opacity: 0,
      duration: 0.75, ease: "back.out(1.5)", stagger: 0.11,
    });
  } else {
    timeline.from(cards, { opacity: 0, duration: 0.5, stagger: 0.1 });
  }
  timeline.fromTo(checks, { "--tick": 0 }, { "--tick": 1, duration: 0.35, ease: "back.out(3)", stagger: 0.16 }, "-=0.25");
});
