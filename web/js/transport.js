// The controls: play button, space bar, and the volume slider.

import { refs, state } from "./state.js";
import { startListening, stopListening } from "./station.js";

let volume = 0.85;

function setVolume(next, persist) {
  volume = Math.min(Math.max(next, 0), 1);
  refs.players.forEach((element) => {
    element.volume = volume;
  });
  refs.volumeWrap.style.setProperty("--volume", volume.toFixed(4));
  refs.volumeWrap.dataset.level = volume === 0 ? "mute" : volume <= 0.5 ? "low" : "high";
  const percent = String(Math.round(volume * 100));
  if (refs.volumeInput.value !== percent) refs.volumeInput.value = percent;
  if (persist === false) return;
  try {
    localStorage.setItem("spoola-volume", String(volume));
  } catch (error) {
    return;
  }
}

export function initTransport() {
  refs.button.addEventListener("click", () => {
    if (state.listening) stopListening();
    else startListening();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === " " && event.target === document.body) {
      event.preventDefault();
      refs.button.click();
    }
  });

  refs.volumeInput.addEventListener("input", () => {
    setVolume(Number(refs.volumeInput.value) / 100);
  });

  try {
    const raw = localStorage.getItem("spoola-volume");
    if (raw !== null) {
      const stored = Number(raw);
      if (Number.isFinite(stored)) volume = stored;
    }
  } catch (error) {
    volume = 0.85;
  }
  setVolume(volume, false);
}