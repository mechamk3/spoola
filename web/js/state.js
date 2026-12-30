// Page elements and the shared playback state. Every module reads and writes
// these two objects, so nothing else needs to import from anything else.

export const refs = {
  button: document.querySelector("#play"),
  title: document.querySelector("#title"),
  artist: document.querySelector("#artist"),
  album: document.querySelector("#album"),
  covers: [
    document.querySelector("#cover-a"),
    document.querySelector("#cover-b"),
  ],
  glows: [
    document.querySelector("#glow-a"),
    document.querySelector("#glow-b"),
  ],
  upnext: document.querySelector("#upnext"),
  upnextName: document.querySelector("#upnext-name"),
  upnextArt: document.querySelector("#upnext-art"),
  bar: document.querySelector("#bar"),
  elapsed: document.querySelector("#elapsed"),
  total: document.querySelector("#total"),
  message: document.querySelector("#message"),
  players: [
    document.querySelector("#audio-a"),
    document.querySelector("#audio-b"),
  ],
  volumeWrap: document.querySelector(".volume"),
  volumeInput: document.querySelector("#volume"),
};

export const state = {
  active: refs.players[0],
  warm: refs.players[1],
  listening: false,
  trackId: null,
  latest: null,
  catchUp: false,
  owedPosition: null,
};