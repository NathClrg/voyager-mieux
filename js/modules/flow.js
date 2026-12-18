/* ==========================================================
   Module flow — « 3 % des visiteurs, 20 % des émissions » (D3).
   Diagramme de flux dessiné par d3.js : deux colonnes empilées
   (part des visiteurs, part des émissions) reliées par des rubans.
   Le ruban rouge (visiteurs venus de hors d'Europe) s'élargit :
   3 % des visiteurs deviennent 20 % des émissions.
   Les rubans se tracent de gauche à droite quand la figure arrive
   à l'écran ; info-bulle au survol de chaque ruban.
   Sources : Réseau Action Climat 2026, d'après l'ADEME.
   ========================================================== */
App.register("flow", () => {
  "use strict";

  const { d3 } = window;
  const svgNode = App.js("flow-svg");
  const figure = App.js("flow");
  if (!svgNode || !d3) return;

  const GROUPS = [
    { key: "far", name: "Hors d'Europe (long-courrier)", visitors: 3, emissions: 20, color: "var(--color-red)", ink: "#141414" },
    { key: "near", name: "France et Europe", visitors: 97, emissions: 80, color: "var(--color-blue)", ink: "#ffffff" },
  ];

  const W = 600;
  const H = 400;
  const COL = 30; // largeur d'une colonne
  const HEAD = 30; // titres des colonnes
  const GAP = 3; // filet entre deux segments
  const x0 = 0;
  const x1 = W - COL;
  const y = d3.scaleLinear().domain([0, 100]).range([HEAD, H]);

  // empilement : hors d'Europe en haut, sur chaque colonne
  let vTop = 0;
  let eTop = 0;
  const data = GROUPS.map((g, i) => {
    const d = {
      ...g,
      v: [y(vTop) + (i ? GAP / 2 : 0), y(vTop + g.visitors) - (i ? 0 : GAP / 2)],
      e: [y(eTop) + (i ? GAP / 2 : 0), y(eTop + g.emissions) - (i ? 0 : GAP / 2)],
    };
    vTop += g.visitors;
    eTop += g.emissions;
    return d;
  });

  // ruban : bords supérieur et inférieur en courbes de Bézier (d3.linkHorizontal)
  const link = d3.linkHorizontal().x((p) => p[0]).y((p) => p[1]);
  const ribbon = (d) => {
    const top = link({ source: [x0 + COL, d.v[0]], target: [x1, d.e[0]] });
    const bottom = link({ source: [x1, d.e[1]], target: [x0 + COL, d.v[1]] });
    return `${top}L${bottom.slice(1)}Z`;
  };

  const svg = d3.select(svgNode).attr("viewBox", `0 0 ${W} ${H}`).text("");
  const clip = svg.append("defs").append("clipPath").attr("id", "flow-clip")
    .append("rect").attr("x", 0).attr("y", 0).attr("height", H).attr("width", App.animate ? COL : W);

  const tip = (event, d) => App.chartTip.show(event,
    `<strong>${d.name}</strong><span>${d.visitors} % des visiteurs · ${d.emissions} % des émissions</span>`);

  const bands = svg.append("g").attr("clip-path", "url(#flow-clip)")
    .selectAll("path").data(data).join("path")
    .attr("class", (d) => `flow__band flow__band--${d.key}`)
    .attr("d", ribbon)
    .style("fill", (d) => d.color)
    .on("pointerenter", tip)
    .on("pointermove", (event) => App.chartTip.move(event))
    .on("pointerleave", () => App.chartTip.hide());

  // colonnes
  const columns = [{ x: x0, key: "v", title: "Visiteurs", anchor: "start" }, { x: x1, key: "e", title: "Émissions", anchor: "end" }];
  columns.forEach((c) => {
    svg.append("g").selectAll("rect").data(data).join("rect")
      .attr("class", "flow__bar")
      .attr("x", c.x).attr("width", COL)
      .attr("y", (d) => d[c.key][0]).attr("height", (d) => d[c.key][1] - d[c.key][0])
      .style("fill", (d) => d.color)
      .on("pointerenter", tip)
      .on("pointermove", (event) => App.chartTip.move(event))
      .on("pointerleave", () => App.chartTip.hide());
    svg.append("text").attr("class", "flow__title")
      .attr("x", c.anchor === "start" ? c.x : c.x + COL).attr("y", HEAD - 10)
      .attr("text-anchor", c.anchor).text(c.title);
  });

  // pourcentages, posés dans les rubans ; un ruban trop fin (le 3 %) reçoit une pastille blanche
  const labels = svg.append("g").attr("class", "flow__labels");
  function pct(xPos, yPos, anchor, text, d, thin) {
    const g = labels.append("g").attr("transform", `translate(${xPos},${yPos})`);
    const label = g.append("text").attr("class", "flow__pct").attr("dy", "0.35em")
      .attr("text-anchor", anchor).style("fill", thin ? "#141414" : d.ink).text(text);
    if (thin) {
      const b = label.node().getBBox();
      g.insert("rect", "text").attr("class", "flow__pill")
        .attr("x", b.x - 8).attr("y", b.y - 3).attr("width", b.width + 16).attr("height", b.height + 6).attr("rx", 8);
    }
  }
  data.forEach((d) => {
    const thinV = d.v[1] - d.v[0] < 34;
    pct(x0 + COL + (thinV ? 22 : 14), thinV ? d.v[1] + 16 : (d.v[0] + d.v[1]) / 2, "start", `${d.visitors} %`, d, thinV);
    pct(x1 - 14, (d.e[0] + d.e[1]) / 2, "end", `${d.emissions} %`, d, false);
  });

  if (!App.animate) return;

  // tracé de gauche à droite, une fois, à l'arrivée de la figure
  labels.attr("opacity", 0);
  window.ScrollTrigger.create({
    trigger: figure, start: "top 75%", once: true,
    onEnter: () => {
      clip.transition().duration(1400).ease(d3.easeCubicInOut).attr("width", W);
      labels.transition().delay(1000).duration(400).attr("opacity", 1);
    },
  });
  void bands;
});
