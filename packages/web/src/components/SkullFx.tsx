import { useEffect, useRef, useState } from 'react';
import type { PlayerView, RoomInfo } from '@isachess/engine';
import { shouldPlaySkull } from '../animation';
import { prefersReducedMotion } from '../animatePieces';

export const SKULL_MS = 3000;

/** A cartoon skull with a snapping jaw and glowing eyes. */
export function Skull() {
  return (
    <svg className="skull" viewBox="0 0 120 142" role="img" aria-label="Skull" data-testid="skull">
      <path className="skull-bone" d="M60 6C31 6 11 26 11 55c0 16 6 27 17 35v14c0 4 3 7 7 7h50c4 0 7-3 7-7V90c11-8 17-19 17-35C109 26 89 6 60 6Z" />
      <path className="skull-crack" d="M60 8 56 24 66 34 58 46" />
      <ellipse className="skull-socket" cx="40" cy="58" rx="15" ry="17" />
      <ellipse className="skull-socket" cx="80" cy="58" rx="15" ry="17" />
      <circle className="skull-eye" cx="40" cy="60" r="5" />
      <circle className="skull-eye" cx="80" cy="60" r="5" />
      <path className="skull-socket" d="M60 74 52 91h16Z" />
      <g className="skull-jaw">
        <path className="skull-bone" d="M31 108h58v18c0 8-5 13-13 13H44c-8 0-13-5-13-13Z" />
        <path className="skull-teeth" d="M45 108v31M60 108v31M75 108v31M31 123h58" />
      </g>
    </svg>
  );
}

/** What the skull says. In a two-player game it names the loser; with three players the winner is simply the last one standing. */
export function skullMessage(view: PlayerView, room: RoomInfo, reason: 'checkmate' | 'stalemate' | 'resign', winner: string): string {
  if (winner !== view.you) return reason === 'resign' ? 'You lost' : 'You were checkmated';
  if (view.opponents.length > 1) return 'Both opponents are out';
  const loser = room.names[view.opponents[0].id] ?? 'Your opponent';
  return `${loser} ${reason === 'resign' ? 'resigned' : 'was checkmated'}`;
}

/** Plays the skull over the screen when the game has just been lost, then gets out of the way. It never blocks clicks. */
export function SkullFx({ view, room }: { view: PlayerView; room: RoomInfo }) {
  const previous = useRef<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const { phase } = view;

  useEffect(() => {
    const play = shouldPlaySkull(previous.current, phase);
    previous.current = phase.kind;
    if (!play || phase.kind !== 'over' || phase.winner === null || prefersReducedMotion()) return;
    setMessage(skullMessage(view, room, phase.reason, phase.winner));
    const timer = setTimeout(() => setMessage(null), SKULL_MS);
    return () => clearTimeout(timer);
  }, [phase, view, room]);

  if (!message) return null;
  return (
    <div className="skull-fx" aria-hidden="true" data-testid="skull-fx">
      <div className="skull-stage">
        <Skull />
        <p className="skull-caption">{message}</p>
      </div>
    </div>
  );
}
