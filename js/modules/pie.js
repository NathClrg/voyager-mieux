/* ==========================================================
   Module pie — part du tourisme dans les émissions de la France (D3).
   Camembert dessiné par d3.js (d3.pie, d3.arc) :
   - des repères tous les 10 % autour du disque, pour lire « un peu plus d'un dixième » ;
   - la part (11 %) s'ouvre depuis midi pendant que le chiffre compte de 0 à 11 ;
   - puis elle se détache du disque avec un petit rebond, étiquetée « Tourisme » ;
   - au survol, elle sort un peu plus ; info-bulle comme les autres graphiques.
   La valeur vient de l'attribut --value de la figure ; le texte
   de la légende reste lu par les lecteurs d'écran.
   Source : ADEME, bilan GES du tourisme, données 2022.
   ========================================================== */
App.register("pie", () => {
  "use strict";

  const { d3 } = window;
  if (!d3) return;

  document.querySelectorAll(".pie").forEach((figure) => {
    const disc = figure.querySelector(".pie__disc");
    if (!disc) return;
    const value = Number(getComputedStyle(figure).getPropertyValue("--value")) || 0;
    const label = figure.querySelector(".pie__label");
    const SIZE = 200;
    const R = SIZE / 2 - 14;          // de la place autour pour les repères et la part détachée
    const POP = 9;                    // décalage de la part détachée
    const POP_HOVER = 15;

    disc.classList.add("pie__disc--d3");
    const svg = d3.select(disc).append("svg")
      .attr("viewBox", `${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`)
      .attr("aria-hidden", "true").attr("focusable", "false");

    const slices = d3.pie().sort(null).value((d) => d.v)([
      { key: "part", v: value, label: `Tourisme · ${value} %`, text: "97 Mt de CO₂e par an" },
      { key: "rest", v: 100 - value, label: `Reste de l'économie · ${100 - value} %`, text: "logement, industrie, transports du quotidien…" },
    ]);
    const part = slices[0];
    const arc = d3.arc().innerRadius(0).outerRadius(R);
    const mid = (part.startAngle + part.endAngle) / 2;
    const offset = (d) => `translate(${Math.sin(mid) * d},${-Math.cos(mid) * d})`;

    // repères tous les 10 % : petits traits noirs juste à l'extérieur du disque
    svg.append("g").attr("class", "pie__ticks")
      .selectAll("line").data(d3.range(10)).join("line")
      .attr("x1", (i) => Math.sin(i * Math.PI / 5) * (R + 4)).attr("y1", (i) => -Math.cos(i * Math.PI / 5) * (R + 4))
      .attr("x2", (i) => Math.sin(i * Math.PI / 5) * (R + (i % 5 ? 8 : 11))).attr("y2", (i) => -Math.cos(i * Math.PI / 5) * (R + (i % 5 ? 8 : 11)));

    // le reste de l'économie : disque blanc cerné
    const rest = svg.append("path").datum(slices[1])
      .attr("class", "pie__slice pie__slice--rest").attr("d", arc);

    // la part du tourisme, dans un groupe qu'on peut détacher
    const group = svg.append("g").attr("class", "pie__part");
    const slice = group.append("path").datum(part)
      .attr("class", "pie__slice pie__slice--part").attr("d", arc);
    // étiquette à droite du disque, reliée au bord de la part par un trait coudé
    const ax = Math.sin(mid) * (R * 0.8), ay = -Math.cos(mid) * (R * 0.8);   // point d'ancrage dans la part
    const tx = R + 22, ty = ay - 8;                                           // début de l'étiquette
    const tag = group.append("g").attr("class", "pie__tag");
    tag.append("path").attr("class", "pie__leader").attr("d", `M${ax} ${ay} L${R * 0.75} ${ty} H${tx}`);
    tag.append("circle").attr("class", "pie__dot").attr("cx", ax).attr("cy", ay).attr("r", 3.5);
    tag.append("rect").attr("x", tx).attr("y", ty - 13).attr("width", 92).attr("height", 26).attr("rx", 13);
    tag.append("text").attr("x", tx + 46).attr("y", ty).attr("text-anchor", "middle").attr("dy", "0.35em").text("Tourisme");

    // info-bulle
    [[slice, part], [rest, slices[1]]].forEach(([sel, d]) => sel
      .on("pointerenter", (event) => {
        App.chartTip.show(event, `<strong>${d.data.label}</strong><span>${d.data.text}</span>`);
        if (d === part && App.animate) group.interrupt("hover").transition("hover").duration(250).ease(d3.easeBackOut).attr("transform", offset(POP_HOVER));
      })
      .on("pointermove", (event) => App.chartTip.move(event))
      .on("pointerleave", () => {
        App.chartTip.hide();
        if (d === part && App.animate) group.interrupt("hover").transition("hover").duration(300).ease(d3.easeCubicOut).attr("transform", offset(POP));
      }));

    if (!App.animate || !window.ScrollTrigger) {
      group.attr("transform", offset(POP));
      return;
    }

    // état de départ : part fermée, étiquette cachée, chiffre à 0
    const end = part.endAngle;
    slice.attr("d", arc({ ...part, endAngle: 0 }));
    tag.attr("opacity", 0);
    const writeLabel = (n) => { if (label) label.textContent = `${n} %`; };
    writeLabel(0);

    window.ScrollTrigger.create({
      trigger: figure, start: "top 80%", once: true,
      onEnter: () => {
        // 1. la part s'ouvre depuis midi, le chiffre compte avec elle
        slice.transition().delay(300).duration(1100).ease(d3.easeCubicOut)
          .attrTween("d", () => (t) => { writeLabel(Math.round(value * t)); return arc({ ...part, endAngle: end * t }); })
          .on("end", () => {
            writeLabel(value);
            // 2. elle se détache avec un rebond, puis l'étiquette apparaît
            group.transition().duration(650).ease(d3.easeBackOut.overshoot(2.4)).attr("transform", offset(POP));
            tag.transition().delay(350).duration(400).attr("opacity", 1);
          });
      },
    });
  });
});
