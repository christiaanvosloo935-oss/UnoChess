import { useEffect, useState } from 'react';
import type { PlayerView, RoomInfo } from '@isachess/engine';
import { CardView } from './CardView';

export function GameOver({ view, room, onRematch }: { view: PlayerView; room: RoomInfo; onRematch: () => void }) {
  const [dismissed, setDismissed] = useState(false);
  const over = view.phase.kind === 'over';
  useEffect(() => {
    if (!over) setDismissed(false); // a rematch starts a fresh game
  }, [over]);
  if (view.phase.kind !== 'over') return null;

  const { winner, reason } = view.phase;
  const title = winner === null ? 'Draw' : winner === view.you ? 'You win!' : `${room.names[winner]} wins`;
  const why = { checkmate: 'Checkmate', stalemate: 'Stalemate', resign: 'Resignation' }[reason];
  const rematchLabel = room.rematch.you ? 'Waiting for opponent…' : room.rematch.opponent ? 'Accept rematch' : 'Rematch';

  if (dismissed) {
    return (
      <div className="gameover-bar" data-testid="gameover-bar">
        <strong>{title}</strong>
        <span className="muted">{why}</span>
        <button type="button" className="secondary" onClick={() => setDismissed(false)} data-testid="show-result">Show result</button>
        <button type="button" onClick={onRematch} disabled={room.rematch.you} data-testid="rematch-bar">{rematchLabel}</button>
      </div>
    );
  }
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-label="Game over">
        <h2 data-testid="result">{title}</h2>
        <p>{why}</p>
        {view.opponentHand && (
          <div className="revealed" data-testid="revealed-hand">
            <span className="muted">{room.names[view.opponent] ?? 'Your opponent'} was holding</span>
            <div className="revealed-cards">
              {view.opponentHand.map((c) => <CardView key={c.id} card={c} disabled small />)}
            </div>
          </div>
        )}
        {room.rematch.opponent && !room.rematch.you && <p>Your opponent wants a rematch.</p>}
        <button type="button" onClick={onRematch} disabled={room.rematch.you} data-testid="rematch">
          {room.rematch.you ? 'Waiting for opponent…' : 'Rematch'}
        </button>
        <div className="modal-links">
          <button type="button" className="secondary" onClick={() => setDismissed(true)} data-testid="show-board">Look at the board</button>
          <a href="/" data-testid="leave-game">Leave game</a>
        </div>
      </div>
    </div>
  );
}
