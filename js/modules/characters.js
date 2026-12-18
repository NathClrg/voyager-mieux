/* ==========================================================
   Module characters — illustrations du site.
   1. Charge les exports SVG (site/assets/illustrations/*.svg, tirés des
      fichiers maîtres design/illustrations/**.ai) et les insère dans
      chaque [data-draw] : data-draw="lea:wave" → lea-wave.svg.
      Insérés dans la page (et non en <img>) pour animer leurs parties.
   2. Leur donne vie (GSAP), selon les parties nommées data-part :
      - Léa : cligne, respire, fait coucou, marche, s'étire ; arrive à chaque écran ;
      - véhicules : nuages de CO₂ (avion, voiture), feuilles (train), roues ;
      - décors : nuages, oiseaux, vagues, étoiles, parallaxe au défilement ;
      - écologie : la brume se dissipe et la nature repousse (bilan, fin).
   Les boucles sont en pause hors écran ; sans animation, tout est figé.
   ========================================================== */
App.register("characters", () => {
  "use strict";

  const { gsap } = window;
  const hosts = App.jsAll("draw");
  const fileName = (host) => host.dataset.draw.replace(":", "-");
  const parts = (svg, name) => [...svg.querySelectorAll(`[data-part="${name}"]`)];
  let instance = 0;

  /** Rend les id du SVG uniques (un même fichier peut être inséré plusieurs fois). */
  function uniqueIds(markup) {
    instance += 1;
    const suffix = `-i${instance}`;
    return markup
      .replace(/<\?xml[^>]*>/, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\bid="([^"]+)"/g, `id="$1${suffix}"`)
      .replace(/url\(#([^)]+)\)/g, `url(#$1${suffix})`)
      .trim();
  }

  const names = [...new Set(hosts.map(fileName))];
  const loading = names.map((name) => fetch(`assets/illustrations/${name}.svg`)
    .then((response) => (response.ok ? response.text() : Promise.reject(new Error(response.status))))
    .then((text) => [name, text])
    .catch((error) => {
      console.error(`[characters] ${name}.svg :`, error);
      return [name, ""];
    }));

  /**
   * Ombres des décors : une ombre CSS posée sur un élément SVG est décalée dans le repère
   * de cet élément. Un groupe agrandi, réduit ou tourné (foule, nuages, bateau, feuilles)
   * aurait donc une ombre plus longue, plus courte ou tournée. On calcule, pour chacun,
   * le décalage local qui donne exactement la lumière du site : 45°, en bas à droite.
   */
  function normalizeShadows(svg) {
    const size = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--shadow-l")) || 7;
    [...svg.children].forEach((el) => {
      if (!el.transform || !el.transform.baseVal.numberOfItems) return;
      if (getComputedStyle(el).filter === "none") return;
      const m = el.transform.baseVal.consolidate().matrix;
      const det = m.a * m.d - m.b * m.c;
      if (Math.abs(det) < 1e-6) return;
      // décalage voulu (size, size) dans le repère du SVG → repère local : inverse de la partie linéaire
      const x = (m.d * size - m.c * size) / det;
      const y = (-m.b * size + m.a * size) / det;
      el.style.filter = `drop-shadow(${x.toFixed(2)}px ${y.toFixed(2)}px 0 rgb(20 20 20 / 0.35))`;
    });
  }

  Promise.all(loading).then((entries) => {
    const files = Object.fromEntries(entries);
    hosts.forEach((host) => { host.innerHTML = files[fileName(host)] ? uniqueIds(files[fileName(host)]) : ""; });
    hosts.filter((host) => host.classList.contains("backdrop")).forEach((host) => {
      const svg = host.querySelector("svg");
      if (svg) normalizeShadows(svg);
    });
    if (App.hasGsap) animate();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  });

  function animate() {
    // GSAP reprend la main sur les rotations (pivot = data-origin)
    document.querySelectorAll("[data-draw] [data-origin]").forEach((part) => {
      const match = /rotate\(([-\d.]+)/.exec(part.getAttribute("transform") || "");
      part.removeAttribute("transform");
      gsap.set(part, { rotation: match ? Number(match[1]) : 0, svgOrigin: part.dataset.origin });
    });

    if (!App.animate) {
      // sans animation : la nature est déjà là, la brume déjà dissipée
      document.querySelectorAll('[data-draw] [data-part="smog"]').forEach((smog) => smog.setAttribute("opacity", "0"));
      return;
    }

    hosts.forEach((host) => {
      const svg = host.querySelector("svg");
      if (!svg) return;
      const [name, pose] = host.dataset.draw.split(":");
      const slide = host.closest(".slide");
      // Léa et les véhicules : animation Lottie construite dans EffectCraft ; sinon, les parties du SVG via GSAP
      const loops = window.lottie && LOTTIE.includes(fileName(host))
        ? [lottieOver(host, svg)]
        : [...lea(svg, name, pose), ...vehicle(svg, name), ...scenery(svg, name)];

      if (host.classList.contains("backdrop")) parallax(svg, slide);
      if (name === "lea" && host.classList.contains("spot")) entrance(host, slide);
      if (name === "meadow") clearSky(svg, slide);
      if (name === "ending") regrow(svg, slide);

      // pause hors écran
      loops.forEach((loop) => loop.pause());
      new IntersectionObserver(([entry]) => {
        loops.forEach((loop) => (entry.isIntersecting ? loop.play() : loop.pause()));
      }).observe(host);
    });
  }

  /* ---------- Lottie (EffectCraft) ---------- */
  // assets/lottie/<nom>.json, construits par tools/build-lottie.ps1 à partir des mêmes SVG
  const LOTTIE = ["lea-stand", "lea-wave", "lea-selfie", "lea-walk", "lea-stretch", "lea-eat", "lea-point", "plane", "car", "train"];

  /** Pose l'animation sur le SVG fixe : le SVG garde la place (même cadrage), puis s'efface quand l'animation est prête. */
  function lottieOver(host, svg) {
    const box = document.createElement("div");
    box.className = "draw-lottie";
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:absolute;inset:0;pointer-events:none;";
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.appendChild(box);
    const anim = window.lottie.loadAnimation({
      container: box, renderer: "svg", loop: true, autoplay: false,
      path: `assets/lottie/${fileName(host)}.json`,
      rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
    });
    anim.addEventListener("DOMLoaded", () => {
      svg.style.visibility = "hidden";
      // Lottie découpe tout ce qui sort du cadre de la composition : une main levée, une aile,
      // une roue qui rebondit seraient coupées net. On laisse le dessin déborder.
      const out = box.querySelector("svg");
      if (out) {
        out.style.overflow = "visible";
        out.querySelectorAll(":scope > g[clip-path]").forEach((g) => g.removeAttribute("clip-path"));
      }
    });
    anim.addEventListener("data_failed", () => { box.remove(); svg.style.visibility = ""; });
    return anim;
  }

  /* ---------- Léa ---------- */
  function lea(svg, name, pose) {
    if (name !== "lea") return [];
    // Léa du fichier Illustrator de Louis, exportée articulée par VectorCraft (tools/export-ai.ps1) :
    // figure (tout le corps), head, arm-l, arm-r (avec l'objet tenu), leg-l, leg-r, case (la valise).
    // Chaque membre tourne autour de son pivot data-origin (cou, épaule, hanche).
    const swing = (name, from, to, duration, extra = {}) => gsap.fromTo(parts(svg, name), { rotation: from },
      { rotation: to, duration, yoyo: true, repeat: -1, ease: "sine.inOut", ...extra });
    const loops = [];
    const figure = parts(svg, "figure");
    const breathe = { transformOrigin: "50% 100%", yoyo: true, repeat: -1, ease: "sine.inOut" };

    if (pose === "walk") {
      // marche sur place avec la valise : jambes en opposition, bras libre qui balance, petit rebond
      loops.push(gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 0.38, ease: "sine.inOut" } })
        .fromTo(parts(svg, "leg-l"), { rotation: -14 }, { rotation: 14 }, 0)
        .fromTo(parts(svg, "leg-r"), { rotation: 14 }, { rotation: -14 }, 0)
        .fromTo(parts(svg, "arm-l"), { rotation: 12 }, { rotation: -12 }, 0)
        .fromTo(parts(svg, "case"), { y: 0 }, { y: -2 }, 0));
      loops.push(gsap.to(figure, { ...breathe, y: -3, duration: 0.19 }));
    } else {
      loops.push(gsap.to(figure, { ...breathe, scaleY: 1.015, duration: 1.6 }));
      loops.push(swing("head", -3, 3, 1.8));
    }
    if (pose === "stand") { loops.push(swing("arm-l", 4, -4, 1.6)); loops.push(swing("arm-r", -4, 4, 1.6)); }
    if (pose === "wave") { loops.push(swing("arm-r", -14, 16, 0.32)); loops.push(swing("arm-l", 3, -3, 1.6)); }
    if (pose === "stretch") { loops.push(swing("arm-l", 8, -6, 1.3)); loops.push(swing("arm-r", -8, 6, 1.3)); }
    if (pose === "point") loops.push(swing("arm-r", -6, 4, 0.7));
    if (pose === "eat") loops.push(swing("arm-r", 6, -10, 1.1));       // la glace monte vers la bouche
    if (pose === "selfie") loops.push(swing("arm-r", -5, 5, 1.4));
    return loops;
  }

  /** Léa entre dans l'écran : petit saut, une fois par passage. */
  function entrance(host, slide) {
    gsap.from(host, {
      y: 60, opacity: 0, scale: 0.92, transformOrigin: "50% 100%", duration: 0.9, ease: "back.out(1.8)",
      scrollTrigger: { trigger: slide, start: "top 55%", toggleActions: "play none none reverse" },
    });
  }

  /* ---------- véhicules : le message écologique ---------- */
  function vehicle(svg, name) {
    const loops = [];
    // nuages de CO₂ : ils sortent du véhicule, grossissent, s'éloignent et se dissipent
    parts(svg, "puff").forEach((puff, i, all) => {
      loops.push(gsap.timeline({ repeat: -1, delay: (i / all.length) * 2.4 })
        .fromTo(puff, { x: 60, y: 8, scale: 0.3, opacity: 0, transformOrigin: "50% 50%" }, { x: 10, y: 0, scale: 0.9, opacity: 1, duration: 0.8, ease: "power1.out" })
        .to(puff, { x: -50, y: -18, scale: 1.2, opacity: 0, duration: 1.6, ease: "power1.in" }));
    });
    // feuilles derrière le train
    parts(svg, "leaf").forEach((leaf, i) => {
      if (name !== "train") return;
      loops.push(gsap.to(leaf, { y: "-=10", rotation: i % 2 ? "-=30" : "+=30", transformOrigin: "50% 50%", duration: 1.1 + i * 0.25, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    });
    if (name === "car") {
      loops.push(gsap.to(parts(svg, "wheel"), { rotation: 360, duration: 0.8, repeat: -1, ease: "none" }));
      loops.push(gsap.to(parts(svg, "vehicle"), { y: -2, duration: 0.2, yoyo: true, repeat: -1 }));
    }
    if (name === "plane") loops.push(gsap.to(parts(svg, "vehicle"), { y: -8, rotation: -2, transformOrigin: "50% 50%", duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    if (name === "train") loops.push(gsap.to(parts(svg, "vehicle"), { y: -1.5, duration: 0.12, yoyo: true, repeat: -1 }));
    // accessoires : ils flottent doucement ; la cabine du téléphérique se balance sous son câble
    if (name === "cablecar") loops.push(gsap.to(parts(svg, "object"), { rotation: 3, transformOrigin: "50% 0%", duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    else if (!["tent", "sign"].includes(name)) parts(svg, "object").forEach((el, i) => loops.push(gsap.to(el, { y: -6, rotation: i % 2 ? 1.5 : -1.5, transformOrigin: "50% 50%", duration: 1.8, yoyo: true, repeat: -1, ease: "sine.inOut" })));
    if (name === "sign") loops.push(gsap.to(parts(svg, "arrow"), { rotation: -4, duration: 1.1, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    if (name === "tent") {
      loops.push(gsap.to(parts(svg, "star"), { opacity: 0.2, duration: 0.8, stagger: { each: 0.4, repeat: -1, yoyo: true } }));
      loops.push(gsap.to(parts(svg, "flame"), { scaleY: 0.82, scaleX: 1.08, transformOrigin: "50% 100%", duration: 0.18, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    }
    return loops;
  }

  /* ---------- décors ---------- */
  /**
   * Nuages : le décor est cadré par le bas (xMidYMax slice) puis agrandi et remonté par la parallaxe,
   * donc sur un écran large le haut du ciel est coupé. On redescend chaque nuage juste assez
   * pour qu'il reste entier dans la partie visible du ciel.
   */
  function keepCloudsInView(svg) {
    const clouds = parts(svg, "cloud");
    if (!clouds.length) return;
    const base = clouds.map((el) => {
      const m = el.transform.baseVal.consolidate()?.matrix;
      const b = el.getBBox();
      return { el, top: (m ? m.f + b.y * m.d : b.y) };
    });
    const fit = () => {
      const w = svg.clientWidth, h = svg.clientHeight;
      if (!w || !h) return;
      const s = Math.max(w / 1600, h / 900);
      const hidden = (900 * s - h) / s + (0.06 * h / 1.08) / s;   // ciel coupé en haut (cadrage + parallaxe)
      const margin = 70;   // en unités du décor : laisse aussi la place au bouton « Animations »
      base.forEach((c) => {
        const dy = Math.max(0, hidden + margin - c.top);
        gsap.set(c.el, { y: `+=${dy - (c.dy || 0)}` });
        c.dy = dy;
      });
    };
    fit();
    window.addEventListener("resize", fit);
  }

  function scenery(svg, name) {
    const loops = [];
    keepCloudsInView(svg);
    parts(svg, "cloud").forEach((el, i) => loops.push(gsap.to(el, { x: i % 2 ? "+=50" : "-=50", duration: 7 + i * 1.5, yoyo: true, repeat: -1, ease: "sine.inOut" })));
    parts(svg, "bird").forEach((el, i) => {
      loops.push(gsap.to(el, { scaleY: 0.35, transformOrigin: "50% 100%", duration: 0.22 + (i % 3) * 0.04, yoyo: true, repeat: -1, ease: "sine.inOut" }));
      loops.push(gsap.to(el, { x: 40, y: -12, duration: 4 + i, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    });
    parts(svg, "person").forEach((el, i) => loops.push(gsap.to(el, { y: -6, duration: 0.5 + (i % 4) * 0.12, yoyo: true, repeat: -1, ease: "sine.inOut", delay: (i % 5) * 0.15 })));
    const waves = parts(svg, "wave");
    if (waves.length) loops.push(gsap.to(waves, { x: 22, opacity: 0.5, duration: 1.8, yoyo: true, repeat: -1, ease: "sine.inOut", stagger: 0.25 }));
    const sun = parts(svg, "sun");
    if (sun.length) loops.push(gsap.to(sun, { scale: 1.05, transformOrigin: "50% 50%", duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    const far = parts(svg, "train-far");
    if (far.length) loops.push(gsap.fromTo(far, { x: -220 }, { x: 1620, duration: 12, repeat: -1, ease: "none" }));

    if (name === "carriage") {
      // parallaxe : plus le plan est proche, plus il défile vite
      [["far", 40], ["mid", 14], ["near", 2.6]].forEach(([part, duration]) =>
        loops.push(gsap.fromTo(parts(svg, part), { x: 0 }, { x: -720, duration, repeat: -1, ease: "none" })));
      loops.push(gsap.fromTo(parts(svg, "steam"), { y: 0, opacity: 0.9 }, { y: -18, opacity: 0, duration: 1.8, repeat: -1, ease: "sine.out" }));
    }
    if (name === "offseason") {
      parts(svg, "leaf").forEach((el, i) => loops.push(gsap.fromTo(el, { y: -120, x: 0, rotation: 0 }, { y: 520, x: 60, rotation: 240, duration: 7 + i, delay: -i * 1.3, repeat: -1, ease: "none", transformOrigin: "50% 50%" })));
    }
    if (name === "beach") {
      // le voilier longe la côte puis revient, en tanguant sur les vagues
      const boat = parts(svg, "boat");
      loops.push(gsap.to(boat, { x: "+=260", duration: 11, yoyo: true, repeat: -1, ease: "sine.inOut" }));
      loops.push(gsap.fromTo(boat, { rotation: -3 }, { rotation: 3, transformOrigin: "50% 100%", duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    }
    if (name === "night") loops.push(gsap.to(parts(svg, "star"), { opacity: 0.25, duration: 0.9, stagger: { each: 0.3, repeat: -1, yoyo: true } }));
    return loops;
  }

  /** Parallaxe : le décor glisse un peu moins vite que la page (agrandi par le haut : aucun vide en bas). */
  function parallax(svg, slide) {
    gsap.set(svg, { scale: 1.08, transformOrigin: "50% 0%" });
    gsap.fromTo(svg, { yPercent: 0 }, {
      yPercent: -6, ease: "none",
      scrollTrigger: { trigger: slide, start: "top bottom", end: "bottom top", scrub: true },
    });
  }

  /* ---------- écologie : la nature reprend ses droits ---------- */
  const plants = (svg) => parts(svg, "grow");

  /** Le bilan : au défilement, la brume se dissipe et la prairie refleurit. */
  function clearSky(svg, slide) {
    gsap.timeline({ scrollTrigger: { trigger: slide, start: "top 75%", end: "center 45%", scrub: 0.8 } })
      .fromTo(parts(svg, "smog"), { opacity: 1 }, { opacity: 0, ease: "none" }, 0)
      .fromTo(plants(svg), { scale: 0, transformOrigin: "50% 100%" }, { scale: 1, ease: "back.out(1.6)", stagger: 0.04 }, 0);
  }

  /** Fin : arbres et fleurs poussent l'un après l'autre. */
  function regrow(svg, slide) {
    gsap.fromTo(plants(svg), { scale: 0, transformOrigin: "50% 100%" }, {
      scale: 1, duration: 0.9, ease: "back.out(1.8)", stagger: 0.08,
      scrollTrigger: { trigger: slide, start: "top 60%", toggleActions: "play none none reverse" },
    });
  }
});
