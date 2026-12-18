/* ==========================================================
   p5.js n° 1 : paysage en shader (WEBGL), style plat.
   Soleil, nuages, montagnes, collines et mer en aplats de couleur,
   calculés dans un fragment shader GLSL.
   GSAP pilote les uniforms :
   - uReveal : le paysage se lève à l'ouverture de la page ;
   - uScroll : le soleil se couche et les plans glissent (ScrollTrigger, scrub) ;
   - uMouse  : léger parallaxe qui suit la souris (gsap.quickTo).
   Animations coupées : une seule image fixe, sans boucle.
   ========================================================== */
App.register("scene", () => {
  "use strict";

  const container = App.js("scene");
  if (!container || !window.p5) return;

  const VERT = `
    precision mediump float;
    attribute vec3 aPosition;
    attribute vec2 aTexCoord;
    void main() {
      gl_Position = vec4(aTexCoord * 2.0 - 1.0, 0.0, 1.0);
    }`;

  const FRAG = `
    precision mediump float;
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uScroll;
    uniform float uReveal;
    uniform float uMouse;
    uniform float uDpr;

    const vec3 SKY  = vec3(0.169, 0.267, 1.0);    // ciel : bleu outremer
    const vec3 WHITE  = vec3(1.0, 1.0, 1.0);        // nuages, neige : blanc
    const vec3 YELLOW  = vec3(1.0, 0.847, 0.302);    // soleil, chemin : jaune
    const vec3 PINK   = vec3(1.0, 0.702, 0.78);     // montagnes, vagues : rose
    const vec3 MINT = vec3(0.494, 0.878, 0.71);    // collines : menthe
    const vec3 BLACK    = vec3(0.078, 0.078, 0.078);  // mer : noir

    // ombre pleine décalée, comme sous les illustrations du site : 7 px à droite, 7 px en bas, noir à 35 %
    const vec3 SHADE = vec3(0.078, 0.078, 0.078);

    // bord net mais lissé sur ~1,5 pixel : aplats sans crénelage
    float edge(float d) {
      float aa = 1.5 / uRes.y;
      return smoothstep(aa, -aa, d);
    }

    // nuage plat des illustrations : trois bosses sur une base droite (distance signée)
    float cloud(vec2 p, vec2 c, float s) {
      vec2 q = (p - c) / s;
      // même dessin que les nuages des décors SVG : une base en pilule, deux bosses dessus
      float d = length(vec2(max(abs(q.x) - 0.0933, 0.0), q.y + 0.0133)) - 0.0267;   // base arrondie
      d = min(d, length(q - vec2(-0.04, 0.016)) - 0.0453);                           // petite bosse
      d = min(d, length(q - vec2(0.032, 0.032)) - 0.056);                            // grosse bosse
      return d * s;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;
      float aspect = uRes.x / uRes.y;
      vec2 p = vec2(uv.x * aspect, uv.y);
      float rise = (1.0 - uReveal) * 0.9;   // tout part du bas
      vec3 col = SKY;
      vec2 DROP = vec2(7.0, -7.0) * uDpr / uRes.y;

      // soleil : se couche avec le défilement
      vec2 sun = vec2(aspect * 0.52 + uMouse * 0.04, 0.7 - uScroll * 0.55 - rise);
      float sunD = length(p - sun) - 0.17;
      col = mix(col, YELLOW, edge(sunD));

      // nuages plats qui vont et viennent sans jamais sortir du cadre
      // (demi-largeur d'un nuage : 0,12 × sa taille ; on garde une petite marge)
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float s = 1.15 - fi * 0.2;
        float halfW = 0.12 * s + 0.03;
        float t = 0.5 + 0.5 * sin(uTime * (0.06 + fi * 0.025) + fi * 2.1);
        vec2 c = vec2(mix(halfW, aspect - halfW, t), 0.88 - fi * 0.08 - rise * 0.5);   // au-dessus des sommets (0,64 au plus haut)
        col = mix(col, WHITE, edge(cloud(p, c, s)));
      }

      float x = uv.x;
      float m = uMouse;

      // montagnes lointaines (rose)
      float far = 0.48 + 0.11 * sin(x * 5.0 + 1.3 + m * 0.15) + 0.05 * sin(x * 13.0 + 0.5)
                - uScroll * 0.12 - rise;
      col = mix(col, PINK, edge(uv.y - far));

      // neige plate sur les sommets
      col = mix(col, WHITE, edge(uv.y - far) * edge(far + 0.045 - uv.y) * step(0.55 - uScroll * 0.12 - rise, far));

      // collines proches (menthe)
      float near = 0.3 + 0.07 * sin(x * 3.2 + 0.4 + m * 0.35) + 0.025 * sin(x * 11.0 + 2.0)
                 - uScroll * 0.05 - rise;
      col = mix(col, MINT, edge(uv.y - near));

      // chemin en pointillés sur la colline (l'itinéraire)
      float pathY = near - 0.06;
      float dash = step(0.5, fract(x * 28.0 - uTime * 0.25));
      col = mix(col, YELLOW, edge(abs(uv.y - pathY) - 0.006) * dash * edge(uv.y - near));

      // route (noire) au premier plan : bord droit, marquage droit qui défile
      float sea = 0.13 - rise;
      col = mix(col, BLACK, edge(uv.y - sea));
      float wave = abs(uv.y - (sea - 0.045)) - 0.004;
      col = mix(col, PINK, edge(wave) * edge(uv.y - sea) * step(0.5, fract(x * 7.0 + uTime * 0.05)));

      gl_FragColor = vec4(col, 1.0);
    }`;

  const state = { reveal: App.animate ? 0 : 1, scroll: 0, mouse: 0 };

  const sketch = new window.p5((p) => {
    let shader;

    p.setup = () => {
      const canvas = p.createCanvas(container.clientWidth, container.clientHeight, p.WEBGL);
      canvas.elt.setAttribute("aria-hidden", "true");
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1)); // net sur les écrans haute densité (plafonné à 2)
      p.noStroke();
      shader = p.createShader(VERT, FRAG);
      if (!App.animate) p.noLoop();
    };

    p.draw = () => {
      p.shader(shader);
      shader.setUniform("uRes", [p.width * p.pixelDensity(), p.height * p.pixelDensity()]);
      shader.setUniform("uTime", App.animate ? p.millis() / 1000 : 4);
      shader.setUniform("uScroll", state.scroll);
      shader.setUniform("uReveal", state.reveal);
      shader.setUniform("uMouse", state.mouse);
      shader.setUniform("uDpr", p.pixelDensity());
      p.plane(p.width, p.height);
    };

    p.windowResized = () => {
      p.resizeCanvas(container.clientWidth, container.clientHeight);
      if (!App.animate) p.redraw();
    };
  }, container);

  // le shader ne tourne que si la couverture est à l'écran
  if (App.animate) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) sketch.loop(); else sketch.noLoop();
    }).observe(container);
  }

  if (!App.animate) return;

  const { gsap } = window;
  gsap.to(state, { reveal: 1, duration: 1.8, delay: 0.3, ease: "power3.out" });
  gsap.to(state, {
    scroll: 1, ease: "none",
    scrollTrigger: { trigger: App.js("slide"), start: "top top", end: "bottom top", scrub: true },
  });

  const toMouse = gsap.quickTo(state, "mouse", { duration: 1.2, ease: "power3.out" });
  window.addEventListener("pointermove", (event) => {
    toMouse((event.clientX / window.innerWidth) * 2 - 1);
  }, { passive: true });
});
