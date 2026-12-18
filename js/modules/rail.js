/* ==========================================================
   Module rail — itinéraire de navigation fixe en bas d'écran.
   Un arrêt par section [data-js~="stop"], placé à la position de la
   section dans la page ; l'arrêt courant porte aria-current.
   La valise Lottie avance avec le défilement ; ses roues ne tournent
   que pendant le défilement.
   ========================================================== */
App.register("rail", () => {
  "use strict";

  const MARGIN = 16; // marge du rail (px)
  const WALKER_CENTER = 16; // milieu de la boîte de la valise (px), si elle n'est pas encore mesurée

  const rail = App.js("rail");
  const list = App.js("rail-stops");
  const walkerBox = App.js("lottie-suitcase");

  const stops = App.jsAll("stop").map((section) => {
    const item = document.createElement("li");
    item.className = "rail__stop";
    const link = document.createElement("a");
    link.className = "rail__link";
    link.href = `#${section.id}`;
    link.textContent = section.dataset.stop;
    link.dataset.label = section.dataset.stop;
    item.appendChild(link);
    list.appendChild(item);
    return { section, item, link };
  });

  const suitcase = window.lottie
    ? window.lottie.loadAnimation({ container: walkerBox, renderer: "svg", loop: true, autoplay: false, path: "assets/lottie/suitcase.json" })
    : null;

  let maxScroll = 1;
  let current = -1;

  const top = (el) => el.getBoundingClientRect().top + window.scrollY;

  function update() {
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    walkerBox.style.transform = `translateX(${MARGIN + progress * (rail.clientWidth - 2 * MARGIN) - (walkerBox.offsetWidth / 2 || WALKER_CENTER)}px)`;

    const reading = window.scrollY + window.innerHeight * 0.4;
    let active = 0;
    stops.forEach(({ section }, index) => {
      if (reading >= top(section)) active = index;
    });
    if (active === current) return;
    current = active;
    stops.forEach(({ link }, index) => {
      if (index === active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  function measure() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const width = rail.clientWidth;
    stops.forEach(({ section, item }) => {
      item.style.left = `${MARGIN + Math.min(1, top(section) / maxScroll) * (width - 2 * MARGIN)}px`;
    });
    update();
  }

  let idleTimer;
  let lastY = window.scrollY;
  window.addEventListener("scroll", () => {
    update();
    if (!suitcase || !App.animate) return;
    const speed = Math.abs(window.scrollY - lastY);
    lastY = window.scrollY;
    suitcase.setSpeed(Math.min(3, 0.6 + speed / 25));
    suitcase.play();
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => suitcase.pause(), 140);
  }, { passive: true });

  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  if (App.hasGsap) window.ScrollTrigger.addEventListener("refresh", measure);
  measure();
});
