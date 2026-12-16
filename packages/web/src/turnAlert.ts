import { useEffect, useRef } from 'react';

export const BASE_TITLE = 'IsaChess';

/** Alert only when the turn has just come round to you, never on the first state after loading. */
export function shouldAlertTurn(prevMine: boolean | null, mine: boolean): boolean {
  return prevMine === false && mine;
}

export const turnTitle = (mine: boolean): string => (mine ? `● Your turn · ${BASE_TITLE}` : BASE_TITLE);

let audio: AudioContext | null = null;

/** Two soft rising notes. Silently does nothing where the browser blocks or lacks audio. */
export function playChime(): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    audio ??= new AC();
    void audio.resume();
    const ctx = audio;
    const start = ctx.currentTime;
    [660, 880].forEach((freq, i) => {
      const at = start + i * 0.15;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.34);
    });
  } catch {
    /* sound is a nicety */
  }
}

/** Marks the browser tab, chimes and (on phones, when the page is in the background) buzzes when it becomes your turn. */
export function useTurnAlert(mine: boolean, muted: boolean): void {
  const previous = useRef<boolean | null>(null);

  useEffect(() => {
    if (shouldAlertTurn(previous.current, mine)) {
      if (!muted) playChime();
      if (document.hidden) navigator.vibrate?.([120, 60, 120]);
    }
    previous.current = mine;
  }, [mine, muted]);

  useEffect(() => {
    document.title = turnTitle(mine);
    return () => {
      document.title = BASE_TITLE;
    };
  }, [mine]);
}
