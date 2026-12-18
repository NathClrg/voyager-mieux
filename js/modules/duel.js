/* ==========================================================
   Module duel — le bilan (D3) : même semaine à Marseille, deux façons.
   Deux barres empilées dessinées par d3.js : le trajet, puis les 7 nuits,
   chaque part étiquetée ; une accolade mesure l'écart (121 kg évités).
   Les barres se remplissent à l'arrivée de la figure ; info-bulle au survol.
   Le texte équivalent reste dans la page (u-sr-only) pour les lecteurs d'écran.
   Calcul : SNCF Voyageurs (avion 125 g, TGV 3,5 g par passager.km, 775 km)
   + ADEME (hôtel 5,3 kg, camping 1,4 kg par nuit), 7 nuits.
   ========================================================== */
App.register("duel", () => {
  "use strict";

  const { d3 } = window;
  const svgNode = App.js("duel-chart");
  if (!svgNode || !d3) return;
  const fmt = App.formatNumber;
  const kgText = (kg) => `${fmt(kg, kg < 20 ? 1 : 0)} kg`; // 12,5 kg comme dans le texte

  const ROWS = [
    { key: "plane", name: "Avion + 7 nuits à l'hôtel", parts: [
      { label: "Avion", kg: (775 * 125) / 1000, color: "var(--color-red)" },
      { label: "Hôtel", kg: 7 * 5.3, color: "#ff9f8a" },
    ] },
    { key: "train", name: "Train + 7 nuits sous la tente", parts: [
      { label: "Train", kg: (775 * 3.5) / 1000, color: "#1f9e6a" },
      { label: "Tente", kg: 7 * 1.4, color: "var(--color-mint)" },
    ] },
  ];
  ROWS.forEach((r) => {
    let start = 0;
    r.parts.forEach((p) => { p.start = start; start += p.kg; });
    r.total = start;
  });
  const saved = ROWS[0].total - ROWS[1].total;

  const svg = d3.select(svgNode);
  const NAME_H = 22;
  const BAR = 26;
  const ROW = NAME_H + BAR + 18;
  const height = ROWS.length * ROW + 34;
  const VALUE = 78;
  const x = d3.scaleLinear().domain([0, ROWS[0].total]);
  let width = 0;

  const tip = (event, p, r) => App.chartTip.show(event, `<strong>${p.label} · ${kgText(p.kg)}</strong><span>${r.name}</span>`);

  function draw(progress) {
    width = svgNode.clientWidth || 480;
    svg.attr("viewBox", `0 0 ${width} ${height}`).attr("height", height);
    x.range([0, width - VALUE]);
    const rowY = (i) => i * ROW;

    const rows = svg.selectAll("g.duel__row").data(ROWS).join((enter) => {
      const g = enter.append("g").attr("class", "duel__row");
      g.append("text").attr("class", "viz-name").attr("y", NAME_H - 7);
      g.append("rect").attr("class", "viz-track").attr("rx", 4);
      g.append("text").attr("class", "viz-value").attr("text-anchor", "end").attr("dy", "0.35em");
      return g;
    }).attr("transform", (d, i) => `translate(0,${rowY(i)})`);
    rows.select("text.viz-name").text((d) => d.name);
    rows.select("rect.viz-track").attr("y", NAME_H).attr("width", x(ROWS[0].total)).attr("height", BAR);
    rows.select("text.viz-value").attr("x", width).attr("y", NAME_H + BAR / 2).text((d) => kgText(d.total));

    rows.each(function (r) {
      const parts = d3.select(this).selectAll("g.duel__part").data(r.parts).join((enter) => {
        const g = enter.append("g").attr("class", "duel__part");
        g.append("rect").attr("class", "viz-bar");
        g.append("text").attr("class", "duel__label").attr("dy", "0.35em");
        return g;
      });
      parts.select("rect")
        .attr("x", (p) => x(p.start * progress)).attr("y", NAME_H).attr("height", BAR)
        .attr("width", (p) => Math.max(0, x(p.kg * progress) - 2))
        .style("fill", (p) => p.color)
        .on("pointerenter", (event, p) => tip(event, p, r))
        .on("pointermove", (event) => App.chartTip.move(event))
        .on("pointerleave", () => App.chartTip.hide());
      // étiquette dans la part si elle a la place
      parts.select("text")
        .attr("x", (p) => x(p.start * progress) + 8).attr("y", NAME_H + BAR / 2)
        .text((p) => (x(p.kg) > 70 ? `${p.label} ${kgText(p.kg)}` : ""))
        .attr("opacity", progress > 0.9 ? 1 : 0);
    });

    // accolade de l'écart, sous la barre du train : de son bout jusqu'au bout de l'avion
    const y0 = rowY(1) + NAME_H + BAR + 10;
    const xa = x(ROWS[1].total * progress);
    const xb = x(ROWS[0].total * progress);
    const brace = svg.selectAll("g.duel__gap").data([0]).join((enter) => {
      const g = enter.append("g").attr("class", "duel__gap");
      g.append("path");
      g.append("text").attr("text-anchor", "middle");
      return g;
    });
    brace.select("path").attr("d", `M${xa},${y0} v8 H${xb} v-8`).attr("opacity", progress > 0.9 ? 1 : 0);
    brace.select("text").attr("x", (xa + xb) / 2).attr("y", y0 + 26)
      .text(`${kgText(saved)} évités`).attr("opacity", progress > 0.9 ? 1 : 0);
  }

  if (!App.animate || !window.ScrollTrigger) {
    draw(1);
  } else {
    draw(0);
    const state = { p: 0 };
    window.ScrollTrigger.create({
      trigger: svgNode, start: "top 80%", once: true,
      onEnter: () => window.gsap.to(state, { p: 1, duration: 1.2, ease: "power3.out", onUpdate: () => draw(state.p) }),
    });
  }
  window.addEventListener("resize", () => draw(1));
});
