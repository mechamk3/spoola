// Primitives for the two audio elements: load, wait, seek, play, clear.

import { state } from "./state.js";

export function waitForMetadata(element) {
  if (element.readyState >= 1) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error("unplayable")); };
    const cleanup = () => {
      element.removeEventListener("loadedmetadata", done);
      element.removeEventListener("error", fail);
      clearTimeout(timer);
    };
    const timer = setTimeout(done, 4000);
    element.addEventListener("loadedmetadata", done);
    element.addEventListener("error", fail);
  });
}

export function seekTo(element, position) {
  const duration = element.duration;
  if (!Number.isFinite(duration) || duration <= 0) {
    state.owedPosition = position;
    return;
  }
  state.owedPosition = null;
  if (position >= duration - 0.25) return;
  element.currentTime = Math.max(position, 0);
}

export function whenDuration(element) {
  if (Number.isFinite(element.duration) && element.duration > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      if (!(Number.isFinite(element.duration) && element.duration > 0)) return;
      element.removeEventListener("durationchange", finish);
      element.removeEventListener("loadedmetadata", finish);
      resolve();
    };
    element.addEventListener("durationchange", finish);
    element.addEventListener("loadedmetadata", finish);
    setTimeout(() => {
      element.removeEventListener("durationchange", finish);
      element.removeEventListener("loadedmetadata", finish);
      resolve();
    }, 2000);
  });
}

export async function playElement(element) {
  try {
    await element.play();
    return true;
  } catch (error) {
    return false;
  }
}

export function clearPlayer(element) {
  element.pause();
  element.muted = false;
  element.src = "";
  element.removeAttribute("src");
  delete element.dataset.id;
  delete element.dataset.primed;
  element.load();
}

export function clearWarm() {
  clearPlayer(state.warm);
}