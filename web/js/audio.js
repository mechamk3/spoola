// The join engine: attach this device to the live station, preload the next
// song, and hand one audio element over to the other without a gap.
//
// main.js injects onJoinFailure (the station's stopListening) so this module
// never has to import the station layer back.

import { state } from "./state.js";
import {
  clearPlayer,
  clearWarm,
  playElement,
  seekTo,
  waitForMetadata,
  whenDuration,
} from "./players.js";

const WARM_LEAD = 30;

let attachJob = Promise.resolve();
let onJoinFailure = () => {};

export function initAudio(joinFailure) {
  onJoinFailure = joinFailure;
}

export function enqueueAttach(now) {
  const run = attachJob.then(() => attach(now));
  attachJob = run.catch(() => {});
  return run;
}

async function attach(now) {
  const track = now.track;
  if (!track) return;
  // Pressing Play joins the live position. Once a song is already
  // playing, leave the playhead alone — correcting it is the jump.
  if (track.id !== state.trackId) {
    if (!state.catchUp && state.warm.dataset.id === track.id && state.warm.readyState >= 2) {
      beginIncoming();
    } else {
      state.trackId = track.id;
      state.active.preload = "auto";
      state.active.src = track.audio;
      state.active.dataset.id = track.id;
      state.active.load();
      await waitForMetadata(state.active);
      if (!state.listening) return;
      if (state.catchUp) {
        await whenDuration(state.active);
        if (!state.listening) return;
        seekTo(state.active, now.position);
      } else {
        state.owedPosition = null;
        state.active.currentTime = 0;
      }
    }
  } else if (state.catchUp) {
    seekTo(state.active, now.position);
  }
  if (!state.listening) return;
  state.catchUp = false;
  if (state.active.paused) {
    const started = await playElement(state.active);
    if (!state.listening) return;
    if (!started) onJoinFailure("Press play to listen.");
  }
}

export function considerWarm(now) {
  const upcoming = now && now.next;
  const track = now && now.track;
  if (!state.listening || !upcoming || !track) return;
  if (upcoming.id === state.trackId || track.id !== state.trackId) return;
  if (state.warm.dataset.id && state.warm.dataset.id !== upcoming.id) clearWarm();
  if (state.warm.dataset.id === upcoming.id) return;
  const heard = Number.isFinite(state.active.currentTime) ? state.active.currentTime : now.position;
  const remaining = (track.duration || 0) - heard;
  if (remaining > WARM_LEAD) return;
  state.warm.preload = "auto";
  state.warm.src = upcoming.audio;
  state.warm.dataset.id = upcoming.id;
  state.warm.load();
  state.warm.addEventListener("loadeddata", () => prime(state.warm), { once: true });
}

function prime(element) {
  if (element.dataset.primed === "1" || element === state.active) return;
  element.dataset.primed = "1";
  element.muted = true;
  const pending = element.play();
  if (!pending) return;
  pending.then(() => {
    if (element === state.active) {
      element.muted = false;
      return;
    }
    element.pause();
    try { element.currentTime = 0; } catch (error) { return; }
    element.muted = false;
  }).catch(() => {
    element.muted = false;
  });
}

export function beginIncoming() {
  if (!state.warm.dataset.id || state.warm.readyState < 2) return false;
  const incoming = state.warm;
  const outgoing = state.active;
  state.owedPosition = null;
  incoming.muted = false;
  if (incoming.currentTime > 0.05) {
    try { incoming.currentTime = 0; } catch (error) { return false; }
  }
  state.warm = outgoing;
  state.active = incoming;
  state.trackId = incoming.dataset.id;
  const pending = incoming.play();
  const release = () => {
    if (outgoing !== state.active) outgoing.pause();
  };
  if (pending) pending.then(release).catch(() => {
    if (state.listening) onJoinFailure("Press play to listen.");
  });
  else release();
  setTimeout(() => {
    if (outgoing !== state.active) clearPlayer(outgoing);
  }, 800);
  return true;
}