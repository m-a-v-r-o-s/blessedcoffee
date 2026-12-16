/* global YT */ // the player API, from the script this file loads
// Background music for the in-shop screen, played from the shop's own YouTube playlist through the
// TV's speakers. The panel is how staff start and steer it; once music is playing it fades out and
// comes back on the first touch of the remote.
//
// Three things make this work unattended, and all three are easy to lose:
//   - Autoplay. A browser will not start audible playback without someone pressing something, so
//     the panel opens asking to be pressed. Turn autoplay on in the kiosk app and `wanted` below
//     starts the music by itself after a reboot instead.
//   - YouTube stops a long session nobody is watching ("Video paused. Continue watching?"). That
//     arrives as an unasked-for pause, so an unasked-for pause is resumed.
//   - A video can go private or region-blocked overnight. An error skips to the next one rather
//     than leaving the room silent.
const panel = document.querySelector('[data-music]');

let player = null;
let playing = false;
// What the shop asked for, as opposed to what the player is doing this second.
let wanted = false;

export const musicPlaying = () => playing;

const REMEMBER = 'bc_tv_music';
const remember = (v) => { try { localStorage.setItem(REMEMBER, v ? '1' : '0'); } catch { /* private mode */ } };
const remembered = () => { try { return localStorage.getItem(REMEMBER) === '1'; } catch { return false; } };

if (panel) start();

function start() {
  const q = new URLSearchParams(location.search);
  // ?list= wins, so a playlist can be tried on the TV without waiting for a deploy.
  const list = q.get('list') || panel.dataset.list;
  if (!list) return; // No playlist set yet: no panel, no dead buttons.

  panel.hidden = false;
  const title = panel.querySelector('[data-music-title]');
  const toggle = panel.querySelector('[data-music-toggle]');
  const hint = panel.querySelector('[data-music-hint]');

  const say = (text) => { if (title) title.textContent = text; };
  const paint = () => {
    panel.classList.toggle('is-on', playing);
    if (toggle) {
      toggle.textContent = playing ? '⏸' : '▶';
      toggle.setAttribute('aria-label', playing ? 'Παύση μουσικής' : 'Έναρξη μουσικής');
    }
    if (hint) hint.hidden = playing;
  };

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player(panel.querySelector('[data-music-mount]'), {
      host: 'https://www.youtube.com', // not the nocookie host: Premium needs the signed-in session
      playerVars: {
        listType: 'playlist', list, loop: 1, autoplay: 0,
        controls: 0, disablekb: 1, modestbranding: 1, rel: 0, playsinline: 1, iv_load_policy: 3,
      },
      events: {
        onReady: () => {
          if (panel.dataset.shuffle === '') player.setShuffle(true);
          say('Έτοιμο');
          paint();
          // Only works where the kiosk app allows autoplay; harmless where it does not.
          if (remembered()) play();
        },
        onStateChange: (e) => {
          playing = e.data === YT.PlayerState.PLAYING;
          if (playing) say(player.getVideoData?.().title || 'Μουσική');
          // An unasked-for pause is YouTube asking whether anyone is still there. Answer yes.
          if (e.data === YT.PlayerState.PAUSED && wanted) setTimeout(() => wanted && player.playVideo(), 1500);
          paint();
          wake();
        },
        // A video that has gone private or region-blocked must not take the room down with it.
        onError: () => { say('Παράλειψη'); if (wanted) setTimeout(() => player.nextVideo(), 600); },
      },
    });
  };

  const api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  document.head.append(api);

  const play = () => { wanted = true; remember(true); player?.playVideo(); };
  const pause = () => { wanted = false; remember(false); player?.pauseVideo(); };

  toggle?.addEventListener('click', () => { if (playing) pause(); else play(); });
  panel.querySelector('[data-music-next]')?.addEventListener('click', () => player?.nextVideo());
  panel.querySelector('[data-music-prev]')?.addEventListener('click', () => player?.previousVideo());

  // A TV remote is a d-pad: left and right already step the boards (src/scripts/tv.js), so music
  // takes OK, up, down and N. Volume here rather than the TV's own, so the shop can nudge it
  // without leaving the page.
  addEventListener('keydown', (e) => {
    if (!player) return;
    const k = e.key.toLowerCase();
    if (e.key === 'Enter') { e.preventDefault(); if (playing) pause(); else play(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); player.setVolume(Math.min(100, player.getVolume() + 5)); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); player.setVolume(Math.max(0, player.getVolume() - 5)); }
    else if (k === 'n') player.nextVideo();
  });

  paint();
}

// The panel is in the way of a menu, so it leaves once the music is running and nobody is touching
// anything. Opacity, never `display`, which would tear down the player and stop the sound.
let idle;
function wake() {
  if (!panel) return;
  panel.classList.remove('is-idle');
  clearTimeout(idle);
  if (playing) idle = setTimeout(() => panel.classList.add('is-idle'), 6000);
}
['pointerdown', 'pointermove', 'keydown'].forEach((e) => addEventListener(e, wake, { passive: true }));
