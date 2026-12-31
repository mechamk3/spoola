// Car-player titles: one line, ellipsis while at rest, then a slow drift to
// the end of the text and back, the way car stereos show long names.
//
// The cycle: hold at the start -> drift to the end -> hold -> drift back ->
// rest with the ellipsis again -> repeat. Text that fits never moves.

import { refs } from "./state.js";

const PAUSE_START = 3000; // ms held at the beginning before drifting
const PAUSE_END = 3000;   // ms held at the end before drifting back
const SPEED = 30;         // px per second, car-stereo pace
const SETTLE = 80;         // ms of slack after a drift finishes

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function watch(inner) {
  const clip = inner.parentElement;
  let generation = 0;

  function rest() {
    inner.classList.remove("scrolling");
    inner.style.transition = "none";
    inner.style.transform = "";
  }

  function run(id) {
    if (id !== generation) return;
    const distance = inner.scrollWidth - clip.clientWidth;
    if (distance <= 1 || reduceMotion.matches) return;
    const duration = (distance / SPEED) * 1000;
    inner.classList.add("scrolling");
    inner.style.transition = `transform ${duration}ms linear`;
    inner.style.transform = `translateX(${-distance}px)`;
    setTimeout(() => {
      if (id !== generation) return;
      inner.style.transform = "translateX(0)";
      setTimeout(() => {
        if (id !== generation) return;
        rest();
        setTimeout(() => run(id), PAUSE_START);
      }, duration + SETTLE);
    }, duration + PAUSE_END);
  }

  function start() {
    generation += 1;
    rest();
    const id = generation;
    setTimeout(() => run(id), PAUSE_START);
  }

  new MutationObserver(start).observe(inner, {
    characterData: true,
    childList: true,
    subtree: true,
  });
  return start;
}

export function initMarquee() {
  const lines = [refs.title, refs.artist, refs.album].map(watch);
  const restart = () => lines.forEach((start) => start());

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(restart, 150);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(restart);
  }

  restart();
}