/* ==========================================================
   Module breakdown — l'empreinte du tourisme par poste (D3).
   Barre empilée à 100 % dessinée par d3.js : trajet 69 %, repas et achats,
   hébergement, autres ; chaque part porte son pourcentage quand elle a la place.
   Enregistré avant le module race : celui-ci anime ensuite les parts
   ([data-js="race-seg"]) à la fin de la course.
   Source : ADEME, bilan GES du tourisme (données 2022), parts « ≈ » calculées.
   ========================================================== */
App.register("breakdown", () => {
  "use strict";

  const { d3 } = window;
  const host = App.js("breakdown");
  if (!host || !d3) return;

  const PARTS = [
    { label: "Trajet", value: 69, color: "var(--color-red)", ink: "#141414" },
    { label: "Repas et achats", value: 13, color: "var(--color-yellow)", ink: "#141414" },
    { label: "Hébergement", value: 7, color: "var(--color-pink)", ink: "#141414" },
    { label: "Autres", value: 11, color: "#d9d9d9", ink: "#141414" },
  ];
  let start = 0;
  PARTS.forEach((p) => { p.start = start; start += p.value; });

  const W = 1000;
  const H = 40;
  const GAP = 3;
  const x = d3.scaleLinear().domain([0, 100]).range([0, W]);
  const svg = d3.select(host).append("svg")
    .attr("class", "viz viz--breakdown").attr("viewBox", `0 0 ${W} ${H}`)
    .attr("preserveAspectRatio", "none").attr("aria-hidden", "true").attr("focusable", "false");

  const seg = svg.selectAll("g").data(PARTS).join("g").attr("data-js", "race-seg");
  seg.append("rect")
    .attr("x", (p) => x(p.start) + (p.start ? GAP / 2 : 0))
    .attr("width", (p) => x(p.value) - GAP)
    .attr("y", 0).attr("height", H).attr("rx", 4)
    .style("fill", (p) => p.color)
    .on("pointerenter", (event, p) => App.chartTip.show(event, `<strong>${p.label} · ${p.value === 69 ? "" : "≈ "}${p.value} %</strong><span>de l'empreinte carbone du tourisme</span>`))
    .on("pointermove", (event) => App.chartTip.move(event))
    .on("pointerleave", () => App.chartTip.hide());
});
