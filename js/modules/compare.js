/* ==========================================================
   Module compare — comparateur de trajets au départ de Paris (D3).
   Graphique en barres dessiné par d3.js : une barre par mode,
   valeur posée sur la barre, échelle en kg, info-bulle au survol
   (le calcul : facteur × distance). Les barres glissent d'une
   destination à l'autre (transitions D3).
   Le graphique est aria-hidden ; le résultat est donné aux
   lecteurs d'écran par une zone aria-live (polite).
   Facteurs : comparateur carbone SNCF Voyageurs (g CO₂e / passager.km).
   ========================================================== */
App.register("compare", () => {
  "use strict";

  const { d3 } = window;
  const fmt = App.formatNumber;
  const MODES = [
    { key: "train", name: "Train", factor: 3.5, color: "var(--color-mint)" },
    { key: "car", name: "Voiture", factor: 89, color: "var(--color-yellow)", note: "2,2 passagers" },
    { key: "plane", name: "Avion", factor: 125, color: "var(--color-red)" },
  ];
  const MAX_KG = (125 * 930) / 1000; // avion vers Nice : haut de l'échelle, fixe d'une destination à l'autre

  const buttons = App.jsAll("dest");
  const live = App.js("result-live");
  const destLabel = App.js("result-dest");
  const kmLabel = App.js("result-km");
  const svgNode = App.js("compare-chart");
  const names = App.js("compare-names");
  let current = null; // { km, name }
  let previousKm = 0;

  const destName = (button) => App.js("dest-name", button).textContent.trim();
  const kgOf = (mode, km) => (mode.factor * km) / 1000;
  const kgText = (kg) => `${fmt(kg, kg < 10 ? 1 : 0)} kg`;

  /** Phrase complète, seule source de l'information pour les lecteurs d'écran. */
  function describe(button) {
    const km = Number(button.dataset.km);
    const [train, car, plane] = MODES.map((m) => kgOf(m, km));
    return `Paris – ${destName(button)}, ${fmt(km)} km, par passager : `
      + `train ${fmt(train, 1)} kg, voiture ${fmt(car)} kg, avion ${fmt(plane)} kg de CO₂e.`;
  }

  // ---------- construction du graphique ----------
  const svg = d3.select(svgNode);
  const gGrid = svg.append("g").attr("class", "chart__grid");
  const gBars = svg.append("g");
  const gValues = svg.append("g");
  const y = d3.scaleLinear().domain([0, MAX_KG]);
  const x = d3.scaleBand().domain(MODES.map((m) => m.key));
  const TOP = 80; // place des valeurs au-dessus de la plus haute barre
  let width = 0;
  let height = 0;

  function layout() {
    width = svgNode.clientWidth;
    height = svgNode.clientHeight;
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    // colonnes alignées sur la rangée d'icônes (même grille, même écart)
    const gap = parseFloat(getComputedStyle(names).columnGap) || 24;
    const step = (width + gap) / MODES.length;
    x.range([0, width]).paddingInner(gap / step).paddingOuter(0);
    y.range([height - 1.5, TOP]);

    // lignes de repère discrètes, sans chiffres : chaque barre porte déjà sa valeur exacte
    const ticks = y.ticks(4).filter((t) => t > 0);
    gGrid.selectAll("line.chart__tick").data(ticks, (d) => d).join("line").attr("class", "chart__tick")
      .attr("x2", width)
      .attr("y1", (d) => Math.round(y(d)) + 0.5).attr("y2", (d) => Math.round(y(d)) + 0.5);
    gGrid.selectAll("line.chart__base").data([0]).join("line").attr("class", "chart__base")
      .attr("x2", width).attr("y1", height - 1.5).attr("y2", height - 1.5);
  }

  function draw(duration) {
    if (!current) return;
    const data = MODES.map((m) => ({ ...m, kg: kgOf(m, current.km) }));
    const t = d3.transition().duration(duration).ease(d3.easeCubicInOut);
    const barY = (d) => Math.min(y(d.kg), height - 6); // le train garde une barre visible

    gBars.selectAll("rect").data(data, (d) => d.key)
      .join((enter) => enter.append("rect")
        .attr("class", (d) => `chart__bar chart__bar--${d.key}`)
        .attr("y", height).attr("height", 0)
        .style("fill", (d) => d.color)
        .on("pointerenter", (event, d) => App.chartTip.show(event, tipHtml(d)))
        .on("pointermove", (event) => App.chartTip.move(event))
        .on("pointerleave", () => App.chartTip.hide()))
      .attr("x", (d) => x(d.key)).attr("width", x.bandwidth())
      .transition(t).delay((d, i) => (duration ? i * 90 : 0))
      .attr("y", barY).attr("height", (d) => height - 1.5 - barY(d));

    gValues.selectAll("text").data(data, (d) => d.key)
      .join((enter) => enter.append("text").attr("class", "chart__value").attr("y", height - 10)
        .each(function () { this._kg = 0; }))
      .attr("x", (d) => x(d.key))
      .transition(t).delay((d, i) => (duration ? i * 90 : 0))
      .attr("y", (d) => barY(d) - 12)
      .textTween(function (d) {
        const from = this._kg || 0;
        this._kg = d.kg;
        const i = d3.interpolateNumber(from, d.kg);
        return (k) => kgText(i(k));
      });
  }

  function tipHtml(d) {
    const kg = kgOf(d, current.km);
    return `<strong>${d.name} · ${kgText(kg)}</strong>`
      + `<span>${fmt(d.factor, d.factor < 10 ? 1 : 0)} g CO₂e/km × ${fmt(current.km)} km${d.note ? ` (${d.note})` : ""}</span>`;
  }

  function show(button, { announce }) {
    const km = Number(button.dataset.km);
    current = { km, name: destName(button) };
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    destLabel.textContent = current.name;
    draw(App.chartDuration(900));

    if (App.animate) {
      d3.select(kmLabel).transition().duration(900).ease(d3.easeCubicInOut)
        .textTween(() => { const i = d3.interpolateRound(previousKm, km); return (k) => `${fmt(i(k))} km`; });
    } else {
      kmLabel.textContent = `${fmt(km)} km`;
    }
    previousKm = km;
    if (announce) live.textContent = describe(button);
  }

  layout();
  window.addEventListener("resize", () => { layout(); draw(0); });
  buttons.forEach((button) => button.addEventListener("click", () => show(button, { announce: true })));

  const initial = buttons.find((b) => b.getAttribute("aria-pressed") === "true");
  live.textContent = describe(initial); // état initial lisible, sans annonce au chargement

  if (App.animate && window.ScrollTrigger) {
    window.ScrollTrigger.create({
      trigger: svgNode, start: "top 80%", once: true,
      onEnter: () => show(initial, { announce: false }),
    });
  } else {
    show(initial, { announce: false });
  }
});
