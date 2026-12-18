/* ==========================================================
   Module paging — défilement « comme des Shorts ».
   Un geste = un écran : un cran de molette ou un glissé du doigt
   fait glisser la page jusqu'à l'écran suivant (ou précédent).
   - La course (écran épinglé) se joue en trois gestes ; un écran plus
     haut que la fenêtre se parcourt par pas de 85 % de hauteur.
   - L'écran qu'on quitte recule et s'assombrit, comme une carte qu'on pousse :
     on voit le suivant arriver par-dessous (voir finish.css, .slide::after).
   - Le curseur des nuits et les champs restent manipulables (ignorés).
   - Clavier, liens du rail et lecteurs d'écran : défilement normal, inchangé.
   - Animations coupées : rien de tout cela, la page défile librement.
   GSAP + ScrollTrigger.observe (Observer intégré à ScrollTrigger).
   ========================================================== */
App.register("paging", () => {
  "use strict";

  if (!App.animate || !window.ScrollTrigger || !window.ScrollTrigger.observe) return;
  const { gsap, ScrollTrigger } = window;
  const root = document.documentElement;
  const slides = App.jsAll("slide");
  root.classList.add("is-paging");

  /** Arrêts de défilement, recalculés à chaque geste (l'épinglage de la course change la page). */
  function stops() {
    const vh = window.innerHeight;
    const max = root.scrollHeight - vh;
    // position dans la mise en page, sans les transformations (l'écran qui recule est réduit : sa boîte visuelle bouge)
    const docTop = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
    const tops = slides.map((s) => Math.round(docTop(s)));
    const list = [];
    tops.forEach((top, i) => {
      const next = i + 1 < tops.length ? tops[i + 1] : max + vh;
      list.push({ y: top, top: true });
      // écran plus long que la fenêtre (course épinglée, liste, sources) : pas intermédiaires
      for (let y = top + vh * 0.85; y < next - vh * 0.25; y += vh * 0.85) list.push({ y: Math.round(y), top: false });
    });
    // arrêts trop proches (moins d'un quart d'écran) fusionnés, le haut d'un écran l'emporte sur un pas intermédiaire :
    // chaque geste fait vraiment avancer
    const minGap = vh * 0.25;
    const kept = [];
    list.map((s) => ({ ...s, y: Math.min(Math.max(0, s.y), max) }))
      .sort((a, b) => a.y - b.y)
      .forEach((s) => {
        const last = kept[kept.length - 1];
        if (!last || s.y - last.y >= minGap) kept.push(s);
        else if (s.top && !last.top) kept[kept.length - 1] = s;
      });
    return kept.map((s) => s.y);
  }

  let busy = false;
  const proxy = { y: 0 };

  function go(direction) {
    if (busy) return;
    const list = stops();
    const here = window.scrollY;
    const target = direction > 0
      ? list.find((y) => y > here + 40)
      : [...list].reverse().find((y) => y < here - 40);
    if (target === undefined) return;
    busy = true;
    App.chartTip && App.chartTip.hide();
    root.style.scrollBehavior = "auto";
    proxy.y = here;
    gsap.to(proxy, {
      y: target,
      duration: Math.min(1.1, 0.55 + Math.abs(target - here) / window.innerHeight * 0.35),
      ease: "power3.inOut",
      onUpdate: () => window.scrollTo(0, proxy.y),
      onComplete: () => {
        root.style.scrollBehavior = "";
        // l'élan d'un pavé tactile continue un instant : on l'absorbe avant le geste suivant
        gsap.delayedCall(0.35, () => { busy = false; });
      },
    });
  }

  ScrollTrigger.observe({
    target: window,
    type: "wheel,touch",
    wheelSpeed: -1, // molette et doigt dans le même sens : « haut » = écran suivant
    tolerance: 12,
    preventDefault: true,
    ignore: "input, textarea, select",
    onUp: () => go(1),
    onDown: () => go(-1),
  });

  // l'écran qu'on quitte recule et s'assombrit (pas la course épinglée, ni les sources)
  slides.forEach((slide) => {
    if (slide.matches(".race, .sources")) return;
    gsap.fromTo(slide, { "--recede": 0 }, {
      "--recede": 1, ease: "none",
      scrollTrigger: { trigger: slide, start: "bottom bottom", end: "bottom top", scrub: true },
    });
  });
});
