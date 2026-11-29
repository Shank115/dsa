// Background cafe music: Kafio's own lo-fi phrases (data_pipeline/music/make_cafe_music.py),
// shuffled into a new order every session and re-shuffled when they run out — never a fixed loop.
// GAPLESS: two players take turns; each phrase file = 8 bars + a TAIL_S reverb tail, and the next
// phrase starts exactly when the tail begins, so the tail overlaps the next downbeat (one continuous song).
// Only plays after setup (never during the intro). Respects the silent switch, mixes with other apps'
// audio, pauses in the background.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'expo-router';
import { AppState, Platform } from 'react-native';

import { useStore } from '@/state/app-store';

import { loadJSON, saveJSON } from './storage';

const TRACKS = [
  require('@/assets/music/phrase-01.mp3'),
  require('@/assets/music/phrase-02.mp3'),
  require('@/assets/music/phrase-03.mp3'),
  require('@/assets/music/phrase-04.mp3'),
  require('@/assets/music/phrase-05.mp3'),
  require('@/assets/music/phrase-06.mp3'),
  require('@/assets/music/phrase-07.mp3'),
  require('@/assets/music/phrase-08.mp3'),
  require('@/assets/music/phrase-09.mp3'),
  require('@/assets/music/phrase-10.mp3'),
  require('@/assets/music/phrase-11.mp3'),
  require('@/assets/music/phrase-12.mp3'),
];
const KEY = 'kafio.music';
const VOLUME = 0.35;
const TAIL_S = 2.0; // keep in sync with TAIL_S in make_cafe_music.py

/** Fisher–Yates shuffle; `avoidFirst` stops the same phrase playing twice in a row across reshuffles. */
function shuffled(avoidFirst?: number): number[] {
  const a = TRACKS.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (a[0] === avoidFirst) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

// Two players for the whole app, created on first use (outside React so they survive re-renders).
let players: AudioPlayer[] = [];
let active = 0; // index of the player carrying the current phrase
let handedOff = false; // current phrase has reached its tail and the next one has started
let oldNeedsLoad = false; // the previous player still holds the old phrase (tail playing)
let order = shuffled();
let pos = 0; // position in `order` of the most recently queued phrase
let musicOn = false;

/** Next phrase index in the shuffled order; reshuffles (no repeat at the seam) when the order runs out. */
function queueNext(): number {
  pos += 1;
  if (pos >= order.length) {
    order = shuffled(order[order.length - 1]);
    pos = 0;
  }
  return order[pos];
}

function loadUpcomingInto(i: number) {
  players[i].pause();
  players[i].replace(TRACKS[queueNext()]);
  oldNeedsLoad = false;
}

function onStatus(i: number, st: AudioStatus) {
  if (i !== active) {
    // the previous phrase's tail finished → preload the phrase after next into this player
    if (st.didJustFinish && oldNeedsLoad) loadUpcomingInto(i);
    return;
  }
  if (!handedOff && musicOn && st.duration > 0 && st.currentTime >= st.duration - TAIL_S) {
    handedOff = true;
    const next = 1 - active;
    players[next].play(); // already loaded with the upcoming phrase
    active = next;
    oldNeedsLoad = true;
    handedOff = false;
  }
}

function ensurePlayers() {
  if (players.length) return;
  players = [createAudioPlayer(TRACKS[order[0]], { updateInterval: 50 }), createAudioPlayer(TRACKS[queueNext()], { updateInterval: 50 })];
  players.forEach((pl, i) => {
    pl.volume = VOLUME;
    pl.addListener('playbackStatusUpdate', (st) => onStatus(i, st));
  });
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
}

function play() {
  musicOn = true;
  try {
    ensurePlayers();
    players[active].play();
  } catch {
    // web may block autoplay until the first tap — handled in the provider
  }
}

function pause() {
  musicOn = false;
  players.forEach((pl) => pl.pause());
  // if we paused during an overlap, drop the old tail and get the next phrase ready
  if (players.length && oldNeedsLoad) loadUpcomingInto(1 - active);
}

type MusicCtx = { enabled: boolean; toggle: () => void };
const Ctx = createContext<MusicCtx>({ enabled: false, toggle: () => {} });

export function MusicProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState<boolean>(() => loadJSON(KEY, true));
  const { prefs } = useStore();
  const pathname = usePathname();
  // only after setup: never during the intro (first install or "Retake intro questions")
  const allowed = prefs.onboarded && !pathname.startsWith('/onboarding');
  const on = enabled && allowed;

  // on/off
  useEffect(() => {
    if (on) play();
    else pause();
  }, [on]);

  // pause in background, resume when back
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && on) play();
      else if (s !== 'active') pause();
    });
    return () => sub.remove();
  }, [on]);

  // browsers block sound until the user interacts — start on the first tap
  useEffect(() => {
    if (Platform.OS !== 'web' || !on || typeof document === 'undefined') return;
    const onTap = () => play();
    document.addEventListener('pointerdown', onTap, { once: true });
    return () => document.removeEventListener('pointerdown', onTap);
  }, [on]);

  const toggle = useCallback(() => {
    setEnabled((v) => {
      saveJSON(KEY, !v);
      return !v;
    });
  }, []);

  return <Ctx.Provider value={{ enabled, toggle }}>{children}</Ctx.Provider>;
}

export const useMusic = () => useContext(Ctx);
