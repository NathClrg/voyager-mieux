/* ==========================================================
   p5.js n° 2 : « Tout le monde au même endroit » (canvas 2D, style plat).
   Le territoire en 100 cases, l'activité touristique en 100 points.
   État réel : 20 cases reçoivent 80 points (4 chacune), les 80 autres
   se partagent les 20 points restants.
   Le bouton redistribue : un point par case. GSAP anime la transition
   (state.mix de 0 à 1) et l'arrivée des points (state.drop).
   Le canvas est aria-hidden : figcaption et zone aria-live portent l'information.
   ========================================================== */
App.register("crowd", () => {
  "use strict";

  const container = App.js("crowd-canvas");
  const button = App.js("crowd-toggle");
  const live = App.js("crowd-live");
  if (!container || !window.p5) {
    if (button) button.hidden = true;
    return;
  }

  const COLS = 10;
  const COLOR = { tile: "#ffffff", hot: "#ff4b2b", dot: "#141414" };

  // 20 cases « saturées » : littoraux, montagne, grandes villes (schéma, pas une carte)
  const HOT = new Set([4, 5, 14, 15, 20, 30, 31, 51, 61, 71, 58, 68, 69, 79, 85, 86, 87, 88, 93, 94]);

  // positions cibles des 100 points dans les deux états
  const crowded = [];
  let calmCount = 0;
  for (let tile = 0; tile < 100; tile += 1) {
    if (HOT.has(tile)) {
      [[0.29, 0.29], [0.71, 0.29], [0.29, 0.71], [0.71, 0.71]].forEach(([dx, dy]) => crowded.push({ tile, dx, dy }));
    } else if (calmCount < 80 && (calmCount++ % 4 === 0)) {
      crowded.push({ tile, dx: 0.5, dy: 0.5 });
    }
  }
  const spread = Array.from({ length: 100 }, (_, tile) => ({ tile, dx: 0.5, dy: 0.5 }));

  // chaque point garde la même cible relative : tri par case pour limiter les croisements
  const dots = crowded.map((from, index) => ({ from, to: spread[index], delay: Math.random() * 0.6 }));

  const state = { mix: 0, drop: App.animate ? 0 : 1 };
  let sketch;

  new window.p5((p) => {
    sketch = p;
    let size;
    let cell;
    const GAP = 5;

    const fit = () => {
      size = Math.min(container.clientWidth, 460);
      cell = (size - GAP * (COLS - 1)) / COLS;
    };

    const tileXY = (tile) => [(tile % COLS) * (cell + GAP), Math.floor(tile / COLS) * (cell + GAP)];
    const lerp = (a, b, t) => a + (b - a) * t;
    const ease = (t) => t * t * (3 - 2 * t);

    p.setup = () => {
      fit();
      p.createCanvas(size, size);
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      p.noStroke();
      if (!App.animate) p.noLoop();
    };

    p.draw = () => {
      p.clear();

      // cases : les cases saturées perdent leur couleur quand on répartit
      for (let tile = 0; tile < 100; tile += 1) {
        const [x, y] = tileXY(tile);
        const hot = HOT.has(tile) ? 1 - state.mix : 0;
        p.fill(p.lerpColor(p.color(COLOR.tile), p.color(COLOR.hot), hot));
        p.rect(x, y, cell, cell, 4);
      }

      // points : chute à l'apparition, puis glissement d'un état à l'autre
      // serrés à quatre par case, les points sont plus petits pour rester distincts
      const r = cell * lerp(0.15, 0.24, ease(state.mix));
      dots.forEach((dot) => {
        const local = p.constrain((state.drop * 1.6 - dot.delay), 0, 1);
        if (local <= 0) return;
        const [fx, fy] = tileXY(dot.from.tile);
        const [tx, ty] = tileXY(dot.to.tile);
        const t = ease(state.mix);
        const x = lerp(fx + dot.from.dx * cell, tx + dot.to.dx * cell, t);
        const yTarget = lerp(fy + dot.from.dy * cell, ty + dot.to.dy * cell, t);
        const y = lerp(-20, yTarget, 1 - (1 - local) ** 3);
        p.fill(COLOR.dot);
        p.circle(x, y, r * 2 * (0.6 + 0.4 * local));
      });
    };

    p.windowResized = () => {
      fit();
      p.resizeCanvas(size, size);
      p.redraw();
    };
  }, container);

  const describe = (spreadOut) => (spreadOut
    ? "Répartition égale : un point d'activité dans chacune des 100 cases, plus aucune case saturée."
    : "Situation réelle : 80 points d'activité dans 20 cases, 20 points pour les 80 autres.");

  button.addEventListener("click", () => {
    const spreadOut = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(spreadOut));
    live.textContent = describe(spreadOut);

    if (App.animate) {
      window.gsap.to(state, { mix: spreadOut ? 1 : 0, duration: 1.4, ease: "power2.inOut" });
    } else {
      state.mix = spreadOut ? 1 : 0;
      sketch.redraw();
    }
  });

  // la boucle de dessin ne tourne que si la figure est à l'écran
  if (App.animate) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) sketch.loop(); else sketch.noLoop();
    }).observe(container);

    window.gsap.to(state, {
      drop: 1, duration: 2.2, ease: "none",
      scrollTrigger: { trigger: container, start: "top 75%", once: true },
    });
  }
});
