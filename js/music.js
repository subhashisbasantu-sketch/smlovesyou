// Background music: YouTube's player sits behind the 3D scene, so only the sound is noticed.
export function createMusic({ videoId, startAt, labels }, button) {
  let player = null;
  let ready = false;
  let wanted = false;
  let failed = false;
  let retries = 0;

  const label = (text, on) => {
    button.querySelector('span').textContent = text;
    button.setAttribute('aria-pressed', String(on));
  };
  label(labels.play, false);

  function fail() {
    failed = true;
    label(labels.failed, false);
  }
  let position = startAt;
  const reload = (from) => player.loadVideoById({ videoId, startSeconds: from });

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('player', {
      width: '320',
      height: '200',
      videoId,
      playerVars: { start: startAt, playsinline: 1, controls: 0, disablekb: 1, rel: 0, origin: location.origin },
      events: {
        onReady: () => {
          ready = true;
          player.getIframe().tabIndex = -1;
          if (wanted) player.playVideo();
        },
        onStateChange: ({ data }) => {
          if (data === YT.PlayerState.PLAYING) { failed = false; retries = 0; label(labels.playing, true); }
          if (data === YT.PlayerState.PAUSED) label(labels.play, false);
          if (data === YT.PlayerState.ENDED && wanted) reload(startAt);
        },
        // One hiccup should not end the song, so pick up from the same spot before giving up.
        onError: () => {
          if (wanted && retries++ < 2) setTimeout(() => reload(position), 1000);
          else fail();
        },
      },
    });
  };

  // Jump back just before the end: smoother than letting the video finish.
  setInterval(() => {
    if (!ready || !wanted || failed) return;
    const state = player.getPlayerState();
    if (state === YT.PlayerState.UNSTARTED || state === YT.PlayerState.CUED) label(labels.play, false);
    if (state !== YT.PlayerState.PLAYING) return;
    const length = player.getDuration();
    position = Math.max(player.getCurrentTime(), startAt);
    if (length && position > length - 1.2) player.seekTo(startAt, true);
  }, 400);

  const api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  api.onerror = fail;
  document.head.append(api);

  // Must run inside a tap, otherwise browsers block the sound.
  function play() {
    wanted = true;
    if (ready && !failed) player.playVideo();
  }

  button.addEventListener('click', () => {
    if (failed) {
      window.open(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&t=${startAt}`, '_blank', 'noopener');
    } else if (ready && player.getPlayerState() === YT.PlayerState.PLAYING) {
      wanted = false;
      player.pauseVideo();
    } else {
      play();
    }
  });

  return { play };
}
