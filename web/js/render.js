// Everything the page paints: cover art, track details, progress, queue card.

import { refs, state } from "./state.js";
import { publishPosition, publishSession } from "./mediaSession.js";

let coverFront = 0;

function fmt(seconds) {
  const whole = Math.max(0, Math.floor(seconds || 0));
  const minutes = Math.floor(whole / 60);
  return minutes + ":" + String(whole % 60).padStart(2, "0");
}

export function paint(position, duration) {
  const ratio = duration ? Math.min(Math.max(position, 0) / duration, 1) : 0;
  refs.bar.style.width = (ratio * 100) + "%";
  refs.elapsed.textContent = fmt(position);
  refs.total.textContent = fmt(duration);
}

export function setPlayButton(on) {
  refs.button.setAttribute("aria-pressed", on ? "true" : "false");
  refs.button.setAttribute("aria-label", on ? "Stop" : "Play");
}

function clearArt() {
  refs.covers.forEach((image) => {
    image.classList.remove("on");
    image.removeAttribute("src");
    image.alt = "";
  });
  refs.glows.forEach((image) => {
    image.classList.remove("on");
    image.removeAttribute("src");
  });
  document.body.classList.remove("has-art");
}

function showCover(track) {
  const next = track.artwork || "";
  const caption = (track.album || track.title || "Cover") + " cover";
  if (!next) {
    clearArt();
    return;
  }
  const front = refs.covers[coverFront];
  if (front.getAttribute("src") === next && front.classList.contains("on")) {
    front.alt = caption;
    return;
  }
  const incoming = 1 - coverFront;
  const cover = refs.covers[incoming];
  const glow = refs.glows[incoming];
  const reveal = () => {
    if (cover.getAttribute("src") !== next) return;
    document.body.classList.add("has-art");
    cover.alt = caption;
    cover.classList.add("on");
    glow.classList.add("on");
    refs.covers[coverFront].classList.remove("on");
    refs.glows[coverFront].classList.remove("on");
    coverFront = incoming;
  };
  glow.src = next;
  cover.src = next;
  if (cover.complete) {
    if (cover.naturalWidth) reveal();
    else clearArt();
    return;
  }
  cover.addEventListener("load", reveal, { once: true });
  cover.addEventListener("error", () => {
    if (cover.getAttribute("src") !== next) return;
    clearArt();
  }, { once: true });
}

// Only touch the DOM when the text actually changes. The station polls
// every few seconds, and rewriting the same string would restart the
// marquee cycle before a long title ever reaches its end.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export function showTrack(track) {
  setText(refs.title, track.title);
  setText(refs.artist, track.artist || "");
  setText(refs.album, track.album && track.album !== track.title ? track.album : "");
  document.title = track.artist ? track.title + " — " + track.artist : track.title;
  showCover(track);
}

function showNext(upcoming) {
  if (!upcoming) {
    refs.upnext.hidden = true;
    refs.upnextName.textContent = "";
    refs.upnextArt.removeAttribute("src");
    refs.upnextArt.alt = "";
    return;
  }
  refs.upnextName.textContent = upcoming.artist
    ? upcoming.title + " — " + upcoming.artist
    : upcoming.title;
  if (upcoming.artwork) {
    if (refs.upnextArt.getAttribute("src") !== upcoming.artwork) refs.upnextArt.src = upcoming.artwork;
    refs.upnextArt.alt = "";
  } else {
    refs.upnextArt.removeAttribute("src");
    refs.upnextArt.alt = "";
  }
  refs.upnext.hidden = false;
}

export function showIdle() {
  refs.title.textContent = "Ready to listen";
  refs.artist.textContent = "";
  refs.album.textContent = "";
  document.title = "Spoola";
  showCover({ artwork: null, title: "", album: "" });
  showNext(null);
  paint(0, 0);
  state.latest = null;
  state.trackId = null;
  publishSession(null, false);
  if (!refs.message.textContent) refs.message.textContent = "The station is on. Press play to join.";
}

export function showHandoff() {
  if (!state.latest || !state.latest.next || state.latest.next.id !== state.trackId) return;
  showTrack(state.latest.next);
  paint(0, state.latest.next.duration || 0);
  publishSession(state.latest.next, true);
}

export function render(now) {
  const track = now.track;
  if (!track) {
    refs.title.textContent = "Nothing queued";
    refs.artist.textContent = "";
    refs.album.textContent = "";
    document.title = "Spoola";
    showCover({ artwork: null, title: "", album: "" });
    showNext(null);
    paint(0, 0);
    refs.message.textContent = "Scan a music folder, then refresh this page.";
    state.trackId = null;
    publishSession(null, false);
    return;
  }
  showTrack(track);
  showNext(now.next);
  if (!state.listening) paint(now.position, track.duration);
  else refs.total.textContent = fmt(track.duration);
  if (!refs.message.textContent.startsWith("Press play")) refs.message.textContent = "";
  publishSession(track, state.listening);
  if (!state.listening) publishPosition(now.position, track.duration);
}