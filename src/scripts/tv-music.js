/* global YT */ // the player API, from the script this file loads
// Background music for the in-shop screen, played from the shop's YouTube playlists through the
// TV's speakers. The panel is how staff start it and switch between stations; it fades out after a
// few seconds whether or not music is playing (a second screen in the same shop stays silent and
// should not wear a music panel), and comes back on the first touch of the remote.
//
// Four things make this work unattended, and all four are easy to lose:
//   - Autoplay. A browser will not start audible playback without someone pressing something, so
//     the panel opens asking to be pressed. Turn autoplay on in the kiosk app and the station the
//     shop last chose starts by itself after a reboot instead.
//   - YouTube stops a long session nobody is watching ("Video paused. Continue watching?"). That
//     arrives as an unasked-for pause, so an unasked-for pause is resumed.
//   - A video can go private or region-blocked overnight. An error skips to the next one rather
//     than leaving the room silent.
//   - A TV remote is a d-pad. While the panel has focus the arrows and OK belong to it, so the
//     shortcuts below stand aside and let the browser move focus between the buttons as usual.
const panel = document.querySelector('[data-music]');

let player = null;
let playing = false;
// What the shop asked for, as opposed to what the player is doing this second.
let wanted = false;

export const musicPlaying = () => playing;

const WANTED = 'bc_tv_music';
const STATION = 'bc_tv_station';
// A screen is set up once, from the screen: open it with ?list=... and it keeps that playlist for
// good, so the plain menu URL has music on it from then on and nobody touches a link again.
const KEPT = 'bc_tv_list';
const KEPT_NAME = 'bc_tv_list_name';
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

if (panel) start();

function start() {
  const q = new URLSearchParams(location.search);
  let stations = [];
  try { stations = JSON.parse(panel.dataset.stations || '[]'); } catch { stations = []; }
  // What this screen plays, in order: the playlist in the URL, then the one it was given last
  // time, then the stations from site.js. ?list=off forgets and hands the screen back to site.js.
  const one = q.get('list');
  if (one === 'off') { save(KEPT, ''); save(KEPT_NAME, ''); }
  else if (one) { save(KEPT, one); save(KEPT_NAME, q.get('name') || ''); }
  const kept = one && one !== 'off' ? one : load(KEPT);
  if (kept) stations = [{ name: (one ? q.get('name') : load(KEPT_NAME)) || 'Μουσική', list: kept }];
  if (!stations.length) return; // Nothing set up yet: no panel, no dead buttons.

  panel.hidden = false;
  const title = panel.querySelector('[data-music-title]');
  const toggle = panel.querySelector('[data-music-toggle]');
  const hint = panel.querySelector('[data-music-hint]');
  const stationName = panel.querySelector('[data-music-station]');
  const stationsRow = panel.querySelector('[data-music-stations-row]');
  if (stationsRow) stationsRow.hidden = stations.length < 2;

  const saved = stations.findIndex((s) => s.list === load(STATION));
  let at = saved === -1 ? 0 : saved;

  const say = (text) => { if (title) title.textContent = text; };
  const paint = () => {
    panel.classList.toggle('is-on', playing);
    if (stationName) stationName.textContent = stations[at].name;
    if (toggle) {
      // Stopped, it is the one thing on the screen to press, so it says so in full. Playing, it
      // shrinks back to an icon and gets out of the way with the rest of the panel.
      toggle.textContent = playing ? '⏸' : '▶ Μουσική';
      toggle.setAttribute('aria-label', playing ? 'Παύση μουσικής' : 'Έναρξη μουσικής');
    }
    if (hint) hint.hidden = playing;
  };

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player(panel.querySelector('[data-music-mount]'), {
      host: 'https://www.youtube.com', // not the nocookie host: Premium needs the signed-in session
      playerVars: {
        listType: 'playlist', list: stations[at].list, loop: 1, autoplay: 0,
        controls: 0, disablekb: 1, modestbranding: 1, rel: 0, playsinline: 1, iv_load_policy: 3,
      },
      events: {
        onReady: () => {
          if (panel.dataset.shuffle === '') player.setShuffle(true);
          say('Έτοιμο');
          paint();
          // Only works where the kiosk app allows autoplay; harmless where it does not.
          if (load(WANTED) === '1') play();
          // So the first press of OK on the remote starts the music, with nothing to aim at first.
          if (!playing) toggle?.focus();
        },
        onStateChange: (e) => {
          playing = e.data === YT.PlayerState.PLAYING;
          // Hand the d-pad back to the boards once the music is going and the panel has left.
          if (playing) { say(player.getVideoData?.().title || 'Μουσική'); toggle?.blur(); }
          else if (!wanted) toggle?.focus();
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

  const play = () => { wanted = true; save(WANTED, '1'); player?.playVideo(); };
  const pause = () => { wanted = false; save(WANTED, '0'); player?.pauseVideo(); };

  const station = (step) => {
    at = (at + step + stations.length) % stations.length;
    save(STATION, stations[at].list);
    say(stations[at].name);
    paint();
    if (!player) return;
    // Switching while the room is listening should keep the room listening.
    if (wanted) player.loadPlaylist({ listType: 'playlist', list: stations[at].list });
    else player.cuePlaylist({ listType: 'playlist', list: stations[at].list });
    if (panel.dataset.shuffle === '') player.setShuffle(true);
  };

  toggle?.addEventListener('click', () => { if (playing) pause(); else play(); });
  panel.querySelector('[data-music-prev]')?.addEventListener('click', () => player?.previousVideo());
  panel.querySelector('[data-music-next]')?.addEventListener('click', () => player?.nextVideo());
  panel.querySelector('[data-music-station-prev]')?.addEventListener('click', () => station(-1));
  panel.querySelector('[data-music-station-next]')?.addEventListener('click', () => station(1));

  // Shortcuts for a remote held in front of the screen, but only while the panel does not have
  // focus: with focus inside it, the d-pad is moving between its buttons and OK is pressing one.
  addEventListener('keydown', (e) => {
    if (!player || panel.contains(document.activeElement)) return;
    const k = e.key.toLowerCase();
    if (e.key === 'Enter') { e.preventDefault(); if (playing) pause(); else play(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); player.setVolume(Math.min(100, player.getVolume() + 5)); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); player.setVolume(Math.max(0, player.getVolume() - 5)); }
    else if (k === 'n') player.nextVideo();
    else if (k === 's') station(1);
  });

  paint();
  wake();
}

// The panel is in the way of a menu, so it leaves once nobody is touching anything, music or not. Opacity, never `display`, which would tear down the player and stop the sound.
let idle;
function wake() {
  if (!panel) return;
  panel.classList.remove('is-idle');
  clearTimeout(idle);
  idle = setTimeout(() => panel.classList.add('is-idle'), playing ? 6000 : 12000);
}
['pointerdown', 'pointermove', 'keydown'].forEach((e) => addEventListener(e, wake, { passive: true }));
