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
  const three = view.opponents.length > 1;
  const seated = [view.you, ...view.opponents.map((o) => o.id)];
  const voted = seated.filter((id) => room.rematch[id]);
  const waiting = seated.length - voted.length;
  const iVoted = !!room.rematch[view.you];
  const rematchLabel = iVoted ? 'Waiting for others…' : voted.length > 0 ? 'Accept rematch' : 'Rematch';

  if (dismissed) {
    return (
      <div className="gameover-bar" data-testid="gameover-bar">
        <strong>{title}</strong>
        <span className="muted">{why}</span>
        <button type="button" className="secondary" onClick={() => setDismissed(false)} data-testid="show-result">Show result</button>
        <button type="button" onClick={onRematch} disabled={iVoted} data-testid="rematch-bar">{rematchLabel}</button>
      </div>
    );
  }
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-label="Game over">
        <h2 data-testid="result">{title}</h2>
        <p>{why}</p>
        {view.opponents.some((o) => o.hand) && (
          <div className="revealed" data-testid="revealed-hand">
            {view.opponents.filter((o) => o.hand && o.hand.length > 0).map((o) => (
              <div key={o.id} className="revealed-hand">
                <span className="muted">{room.names[o.id] ?? 'Your opponent'} was holding</span>
                <div className="revealed-cards">
                  {o.hand!.map((c) => <CardView key={c.id} card={c} disabled small />)}
                </div>
              </div>
            ))}
          </div>
        )}
        {!three && room.rematch[view.opponents[0].id] && !iVoted && <p>Your opponent wants a rematch.</p>}
        {three && voted.length > 0 && (
          <p data-testid="rematch-votes">Rematch: {voted.map((id) => (id === view.you ? 'You' : room.names[id] ?? 'Player')).join(', ')}</p>
        )}
        {three && iVoted && waiting > 0 && <p>Waiting for {waiting} more to vote</p>}
        <button type="button" onClick={onRematch} disabled={iVoted} data-testid="rematch">
          {iVoted ? (three ? 'Waiting for others…' : 'Waiting for opponent…') : 'Rematch'}
        </button>
        <div className="modal-links">
          <button type="button" className="secondary" onClick={() => setDismissed(true)} data-testid="show-board">Look at the board</button>
          <a href="/" data-testid="leave-game">Leave game</a>
        </div>
      </div>
    </div>
  );
}
