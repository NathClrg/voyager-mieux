/* ==========================================================
   Module nights — « Dormir » (D3) : durée du séjour × émissions par nuit,
   comparées à un aller Paris – Marseille en avion (97 kg).
   Graphique en barres horizontales dessiné par d3.js : une barre par
   hébergement, valeur au bout, et l'aller en avion en ligne de repère
   qui traverse les trois barres. Les barres glissent quand le curseur bouge.
   Le curseur est un input range natif (clavier et lecteurs d'écran) ;
   le résultat est annoncé dans une zone aria-live.
   ========================================================== */
App.register("nights", () => {
  "use strict";

  const { d3 } = window;
  const fmt = App.formatNumber;
  const REFERENCE_KG = (775 * 125) / 1000; // un aller Paris – Marseille en avion : 96,9 kg
  const SCALE_KG = 5.3 * 21; // haut de l'échelle : 21 nuits à l'hôtel
  const ROWS = [
    { key: "camping", name: "Camping", factor: 1.4, color: "var(--color-mint)" },
    { key: "rental", name: "Location", factor: 5.2, color: "var(--color-pink)" },
    { key: "hotel", name: "Hôtel", factor: 5.3, color: "var(--color-yellow)" },
  ];
  const NAMES = ["camping", "location", "hôtel"];

  const range = App.js("nights-range");
  const count = App.js("nights-count");
  const live = App.js("nights-live");
  const svgNode = App.js("nights-chart");
  const field = App.js("nights-field");
  const bubble = App.js("nights-bubble");
  const ticks = App.js("nights-ticks");
  if (!range || !svgNode || !d3) return;

  const kgText = (kg) => `${fmt(kg, kg < 10 ? 1 : 0)} kg`;
  const svg = d3.select(svgNode);
  const LABEL = 92; // colonne des noms
  const VALUE = 74; // colonne des valeurs
  const ROW = 34;
  const BAR = 16;
  const TOP = 30; // place de l'étiquette de la ligne avion
  const height = TOP + ROWS.length * ROW;
  const x = d3.scaleLinear().domain([0, SCALE_KG]);
  let width = 0;

  const gTracks = svg.append("g");
  const gBars = svg.append("g");
  const gNames = svg.append("g");
  const gValues = svg.append("g");
  const gRef = svg.append("g").attr("class", "viz-ref");
  gRef.append("line");
  const refLabel = gRef.append("text").attr("class", "viz-ref__label").attr("y", 12);
  // pastille qui apparaît quand l'hôtel dépasse l'aller en avion
  const badge = gRef.append("g").attr("class", "viz-ref__badge").attr("opacity", 0);
  badge.append("rect").attr("height", 18).attr("rx", 9).attr("y", 0);
  const badgeText = badge.append("text").attr("y", 9).attr("dy", "0.35em").attr("text-anchor", "middle").text("plus qu'un aller en avion !");
  let crossed = null;

  // repères du curseur : un par nuit, une étiquette par semaine (clic = aller à cette semaine)
  const MIN = Number(range.min), MAX = Number(range.max);
  if (ticks) {
    for (let n = MIN; n <= MAX; n++) {
      const t = document.createElement("span");
      const week = n % 7 === 0;
      t.className = `range__tick${week ? " range__tick--week" : ""}`;
      t.dataset.n = n;
      t.style.setProperty("--i", (n - MIN) / (MAX - MIN));
      if (week) {
        t.innerHTML = `<span>${n / 7} sem.</span>`;
        t.addEventListener("click", () => { range.value = n; update(true); });
      }
      ticks.appendChild(t);
    }
  }

  function layout() {
    width = svgNode.clientWidth || 420;
    svg.attr("viewBox", `0 0 ${width} ${height}`).attr("height", height);
    x.range([LABEL, width - VALUE]);
    const y = (i) => TOP + i * ROW + (ROW - BAR) / 2;
    gNames.selectAll("text").data(ROWS).join("text").attr("class", "viz-name")
      .attr("x", 0).attr("y", (d, i) => y(i) + BAR / 2).attr("dy", "0.35em").text((d) => d.name);
    gTracks.selectAll("rect").data(ROWS).join("rect").attr("class", "viz-track")
      .attr("x", x(0)).attr("y", (d, i) => y(i)).attr("width", x(SCALE_KG) - x(0)).attr("height", BAR).attr("rx", 4);
    gBars.selectAll("rect").data(ROWS).join("rect").attr("class", "viz-bar")
      .attr("x", x(0)).attr("y", (d, i) => y(i)).attr("height", BAR).attr("rx", 4)
      .style("fill", (d) => d.color);
    gValues.selectAll("text").data(ROWS).join("text").attr("class", "viz-value")
      .attr("x", width).attr("y", (d, i) => y(i) + BAR / 2).attr("dy", "0.35em").attr("text-anchor", "end");
    const rx = Math.round(x(REFERENCE_KG)) + 0.5;
    gRef.select("line").attr("x1", rx).attr("x2", rx).attr("y1", 18).attr("y2", height);
    refLabel.attr("x", rx).attr("text-anchor", "end").attr("dx", -6).text("1 aller en avion · 97 kg");
    const bw = badgeText.node().getComputedTextLength() + 16;
    badge.select("rect").attr("x", rx - 6 - bw).attr("width", bw);
    badgeText.attr("x", rx - 6 - bw / 2);
  }

  function update(animate) {
    const nights = Number(range.value);
    count.textContent = nights;
    const pct = (nights - MIN) / (MAX - MIN);
    if (field) field.style.setProperty("--pct", pct);
    range.style.setProperty("--pct", pct);
    if (bubble) bubble.textContent = `${nights} nuit${nights > 1 ? "s" : ""}`;
    if (ticks) ticks.querySelectorAll(".range__tick").forEach((t) => {
      const n = Number(t.dataset.n);
      t.classList.toggle("is-past", n <= nights);
      t.classList.toggle("is-current", n === nights);
    });
    const duration = animate && App.animate ? 450 : 0;
    const data = ROWS.map((r) => ({ ...r, kg: r.factor * nights }));
    gBars.selectAll("rect").data(data).transition().duration(duration).ease(d3.easeCubicOut)
      .attr("width", (d) => Math.max(0, x(Math.min(d.kg, SCALE_KG)) - x(0)));
    gValues.selectAll("text").data(data).text((d) => kgText(d.kg))
      .classed("is-over", (d) => d.kg > REFERENCE_KG);

    const hotel = ROWS[2].factor * nights;
    const over = hotel > REFERENCE_KG;
    if (over !== crossed) {
      gRef.classed("is-crossed", over);
      badge.transition().duration(duration ? 250 : 0).attr("opacity", over ? 1 : 0);
      refLabel.transition().duration(duration ? 250 : 0).attr("opacity", over ? 0 : 1);
      crossed = over;
    }
    const ratio = REFERENCE_KG / hotel;
    const details = data.map((d, i) => `${NAMES[i]} ${fmt(d.kg, 0)} kg`).join(", ");
    let comparison = "autant qu'un aller en avion";
    if (ratio >= 1.05) comparison = `${fmt(ratio, 1)} fois moins qu'un aller en avion`;
    else if (ratio <= 0.95) comparison = "plus qu'un aller en avion";
    live.textContent = `${nights} nuits à l'hôtel : ${fmt(hotel, 0)} kg de CO₂e, ${comparison} (97 kg). Détail : ${details}.`;
  }

  /* ---------- Le disque jour / nuit ----------
     Un grand disque, centré sur le bas de la diapositive, derrière les montagnes :
     une moitié nuit (noire, étoilée), une moitié jour (bleue, soleil et nuages).
     Au repos, la nuit est en haut. Quand on bouge le curseur, il fait un tour en douceur
     (une journée qui passe) : le jour monte avec son soleil, puis la nuit revient.
     Quand le jour est en haut, étoiles et lune s'effacent et les montagnes s'éclairent.
     Animations coupées : le disque ne tourne pas. */
  const slide = svgNode.closest(".slide");
  const TURNS = 1;        // un tour (une journée) à chaque mouvement du curseur
  const DURATION = 2;     // en secondes, départ et arrivée en douceur
  let spinning = false;
  let dial = null;
  let lastNights = Number(range.value);
  const spin = { angle: 0 };

  function ensureDial() {
    if (dial || !slide) return;
    dial = document.createElement("div");
    dial.className = "skydial";
    dial.setAttribute("aria-hidden", "true");
    const stars = [[-50, -62, 0.45], [-22, -80, 0.3], [8, -58, 0.5], [36, -74, 0.35], [60, -40, 0.4], [-70, -30, 0.35], [-8, -34, 0.3], [24, -90, 0.3], [-36, -46, 0.3], [48, -60, 0.3]]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="0.85"/>`).join("");
    const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(180)" fill="#fff">
        <rect x="-18" y="-2" width="36" height="8" rx="4"/><circle cx="-6" cy="-2.4" r="6.8"/><circle cx="4.8" cy="-4.8" r="8.4"/></g>`;
    dial.innerHTML = `<svg viewBox="-100 -100 200 200">
        <path d="M-100 0 A100 100 0 0 1 100 0 Z" fill="var(--color-black)"/>
        <path d="M-100 0 A100 100 0 0 0 100 0 Z" fill="var(--color-blue)"/>
        ${stars}
        <circle cx="0" cy="66" r="5" fill="var(--color-yellow)"/>
        ${cloud(-34, 60, 0.26)}${cloud(30, 48, 0.2)}
      </svg>`;
    slide.insertBefore(dial, slide.firstChild); // sous le décor : les montagnes passent devant
    sizeDial();
  }

  // le disque couvre tout le ciel : rayon = distance du centre (milieu du bas) au coin haut
  function sizeDial() {
    if (!dial) return;
    const w = slide.clientWidth, h = slide.clientHeight;
    const d = 2 * Math.hypot(w / 2, h) + 4;
    dial.style.width = dial.style.height = `${d}px`;
  }

  // ce qui s'éteint le jour : étoiles du décor, lune (et son disque noir) et étincelles de la tente
  let bitsCache = null;
  function nightBits() {
    if (bitsCache && bitsCache.length) return bitsCache;
    const bits = [];
    const backdrop = slide.querySelector(".backdrop svg");
    if (backdrop) backdrop.querySelectorAll(":scope > circle").forEach((c) => bits.push(c));
    const tent = slide.querySelector('[data-draw="tent"] svg');
    if (tent) {
      const box = tent.viewBox.baseVal;
      tent.querySelectorAll("path").forEach((p) => {
        const fill = (p.getAttribute("fill") || "").toLowerCase();
        const b = p.getBBox();
        const high = b.y + b.height / 2 < box.y + box.height * 0.45;
        const small = b.width * b.height < box.width * box.height * 0.02;
        const moon = /^#f[0-9a-f]d[0-9a-f]4c$/.test(fill);
        const moonMask = /^#1[0-9a-f]1[0-9a-f]1[0-9a-f]$/.test(fill);
        const spark = small && fill.startsWith("#fe");
        if (high && (moon || moonMask || spark)) bits.push(p);
      });
    }
    bitsCache = bits;
    return bits;
  }

  function render() {
    dial.style.rotate = `${spin.angle}deg`;
    const day = (1 - Math.cos((spin.angle * Math.PI) / 180)) / 2; // 0 nuit en haut, 1 jour en haut
    const backdrop = slide.querySelector(".backdrop svg");
    if (backdrop) backdrop.style.filter = day > 0.001 ? `brightness(${1 + 0.9 * day})` : "";
    nightBits().forEach((el) => { el.style.opacity = 1 - day; });
  }

  layout();
  update(false);
  range.addEventListener("input", () => {
    update(true);
    const nights = Number(range.value);
    const delta = nights - lastNights;
    lastNights = nights;
    if (!delta || !App.animate || !window.gsap) return;
    ensureDial();
    // un tour dans le sens du curseur, qui démarre et s'arrête en douceur ;
    // tant qu'il tourne, bouger encore le curseur ne relance rien
    if (spinning) return;
    spinning = true;
    window.gsap.to(spin, {
      angle: spin.angle + Math.sign(delta) * TURNS * 360, duration: DURATION, ease: "sine.inOut",
      onUpdate: render, onComplete: () => { spinning = false; },
    });
  });
  window.addEventListener("resize", () => { layout(); update(false); sizeDial(); });
});
