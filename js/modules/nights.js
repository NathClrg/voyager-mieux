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

  layout();
  update(false);
  range.addEventListener("input", () => update(true));
  window.addEventListener("resize", () => { layout(); update(false); });
});
