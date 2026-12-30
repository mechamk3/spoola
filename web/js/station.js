// The station client: poll /now, join and leave the live station, and react
// to what the audio elements report while playing.

import { refs, state } from "./state.js";
import { clearPlayer, seekTo } from "./players.js";
import { paint, render, setPlayButton, showHandoff, showIdle, showTrack } from "./render.js";
import { publishPosition } from "./mediaSession.js";
import { beginIncoming, considerWarm, enqueueAttach } from "./audio.js";

let requestId = 0;
let pollTimer = 0;
let handingOff = false;

export function registerAudioEvents() {
  refs.players.forEach((element) => {
    element.addEventListener("timeupdate", onTime);
    element.addEventListener("ended", onEnded);
    element.addEventListener("durationchange", () => {
      if (element === state.active && state.owedPosition !== null) seekTo(element, state.owedPosition);
    });
  });
}

function waitingForStation(now) {
  if (!state.latest || !state.latest.next || !state.latest.track || !now.track) return false;
  if (state.trackId !== state.latest.next.id || now.track.id !== state.latest.track.id) return false;
  if (state.latest.next.id === state.latest.track.id && now.position < 2) return false;
  return true;
}

export async function refresh() {
  const token = ++requestId;
  let now;
  try {
    const response = await fetch("/now", { cache: "no-store" });
    if (!response.ok) throw new Error(String(response.status));
    now = await response.json();
  } catch (error) {
    if (token === requestId) refs.message.textContent = "The station is not responding.";
    return;
  }
  if (token !== requestId || !state.listening || waitingForStation(now)) return;
  state.latest = now;
  render(now);
  if (!now.track) {
    clearPlayer(state.active);
    return;
  }
  if (!state.listening) return;
  try {
    await enqueueAttach(now);
    considerWarm(now);
  } catch (error) {
    if (state.listening) refs.message.textContent = "This file could not be played.";
  }
}

export function startPolling() {
  stopPolling();
  pollTimer = setInterval(refresh, 4000);
}

export function stopPolling() {
  if (!pollTimer) return;
  clearInterval(pollTimer);
  pollTimer = 0;
}

export function stopListening(note) {
  state.owedPosition = null;
  state.listening = false;
  requestId += 1;
  stopPolling();
  document.body.classList.remove("listening");
  refs.players.forEach(clearPlayer);
  setPlayButton(false);
  refs.message.textContent = note || "";
  showIdle();
}

export async function startListening() {
  state.catchUp = true;
  state.listening = true;
  document.body.classList.add("listening");
  setPlayButton(true);
  refs.message.textContent = "";
  startPolling();
  await refresh();
}

function handoff() {
  if (handingOff || !state.listening) return false;
  if (!state.warm.dataset.id || state.warm.dataset.id === state.trackId || state.warm.readyState < 2) return false;
  handingOff = true;
  const started = beginIncoming();
  handingOff = false;
  if (!started) return false;
  showHandoff();
  refresh();
  return true;
}

function onTime(event) {
  if (event.target !== state.active || !state.listening || !Number.isFinite(state.active.duration)) return;
  paint(state.active.currentTime, state.active.duration);
  publishPosition(state.active.currentTime, state.active.duration);
  if (state.latest) considerWarm(state.latest);
  if (state.active.duration - state.active.currentTime <= 0.4) handoff();
}

function onEnded(event) {
  if (event.target !== state.active || !state.listening) return;
  if (!handoff()) refresh();
}