// Phone lock screen: title, artist, cover, and the live position.

export function publishSession(track, playing) {
  if (!("mediaSession" in navigator)) return;
  if (!track) {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = "none";
    return;
  }
  const artwork = [];
  if (track.artwork) {
    const item = { src: new URL(track.artwork, location.origin).href };
    if (track.artworkType) item.type = track.artworkType;
    artwork.push(item);
  }
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title || "",
    artist: track.artist || "",
    album: track.album || "",
    artwork,
  });
  navigator.mediaSession.playbackState = playing ? "playing" : "paused";
}

export function publishPosition(position, duration) {
  if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
  if (!duration || duration <= 0) return;
  const safe = Math.min(Math.max(position || 0, 0), Math.max(duration - 0.1, 0));
  try {
    navigator.mediaSession.setPositionState({
      duration: duration,
      playbackRate: 1,
      position: safe,
    });
  } catch (error) {
    return;
  }
}