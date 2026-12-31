// Entry point. Wires the modules together and starts the page.

import { state } from "./state.js";
import { initAudio } from "./audio.js";
import { registerAudioEvents, startListening, stopListening } from "./station.js";
import { initTransport } from "./transport.js";
import { initMarquee } from "./marquee.js";
import { showIdle } from "./render.js";

// The audio engine reports a failed join through this hook instead of
// importing the station layer back.
initAudio(stopListening);

registerAudioEvents();
initTransport();
initMarquee();

if ("mediaSession" in navigator) {
  try {
    navigator.mediaSession.setActionHandler("play", () => {
      if (!state.listening) startListening();
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      if (state.listening) stopListening();
    });
  } catch (error) {
    // This browser offers the lock screen without action handlers.
  }
}

showIdle();