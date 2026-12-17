import { useCallback, useEffect, useRef, useState } from 'react';
import { Brand } from './components/Brand';
import { CardGuideModal } from './components/CardGuide';
import { Chat } from './components/Chat';
import { Game } from './components/Game';
import { Home } from './components/Home';
import { useGame } from './useGame';
import { takenColours } from './api';
import { getColour, getNickname, getSeat, saveColour, saveNickname } from './seat';
import { ColourPicker } from './components/ColourPicker';
import type { PieceColour } from '@isachess/engine';
import { PIECE_COLOURS } from './pieceColours';

function usePath(): [string, (path: string) => void] {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const onPop = () => setPath(location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const go = useCallback((next: string) => {
    history.pushState(null, '', next);
    setPath(next);
  }, []);
  return [path, go];
}

function NicknamePrompt({ gameId, onDone }: { gameId: string; onDone: (nick: string, colour: PieceColour) => void }) {
  const [nick, setNick] = useState(getNickname());
  const [colour, setColour] = useState(getColour());
  const [taken, setTaken] = useState<PieceColour[]>([]);
  useEffect(() => {
    void takenColours(gameId).then((used) => {
      setTaken(used);
      // Start on a colour nobody has, preferring black and white.
      setColour((mine) => (used.includes(mine) ? (['black', 'white', ...PIECE_COLOURS] as PieceColour[]).find((c) => !used.includes(c)) ?? mine : mine));
    });
  }, [gameId]);
  return (
    <main className="home">
      <Brand />
      <p className="tagline">You've been invited to a game.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (nick.trim()) onDone(nick.trim(), colour); }}>
        <label>
          Your nickname
          <input value={nick} maxLength={20} autoFocus onChange={(e) => setNick(e.target.value)} data-testid="nickname" />
        </label>
        <ColourPicker value={colour} onChange={setColour} taken={taken} />
        <button type="submit" data-testid="join-game">Join game</button>
      </form>
    </main>
  );
}

function GameRoute({ gameId, go }: { gameId: string; go: (path: string) => void }) {
  const [nickname, setNickname] = useState<string | null>(() => (getSeat(gameId) ? getNickname() : null));
  const [colour, setColour] = useState(getColour());
  const [guide, setGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { conn, send, rematch, chat, me, sendChat, lastError, errorKey, clearError } = useGame(gameId, nickname, colour);

  useEffect(() => {
    if (conn.status === 'gone' && conn.reason === 'not-found') go('/?note=gone');
  }, [conn, go]);

  if (nickname === null) {
    return <NicknamePrompt gameId={gameId} onDone={(n, c) => { saveNickname(n); saveColour(c); setColour(c); setNickname(n); }} />;
  }
  switch (conn.status) {
    case 'connecting':
    case 'reconnecting':
      return <main className="home"><p>{conn.status === 'connecting' ? 'Connecting…' : 'Connection lost. Reconnecting…'}</p></main>;
    case 'gone':
      return <main className="home"><Brand /><p>This game is full.</p><a href="/">Start your own game</a></main>;
    case 'lobby': {
      const link = `${location.origin}/g/${gameId}`;
      return (
        <main className="home">
          <h1>Waiting for {conn.needed} more {conn.needed === 1 ? 'player' : 'players'}…</h1>
          {conn.names.length > 0 && <p className="muted" data-testid="lobby-names">Joined: {conn.names.join(', ')}</p>}
          <p>Send them this link:</p>
          <input readOnly value={link} data-testid="copy-link" onFocus={(e) => e.target.select()} />
          <button
            data-testid="copy-link-button"
            onClick={() => {
              void navigator.clipboard?.writeText(link);
              setCopied(true);
              clearTimeout(copyTimer.current);
              copyTimer.current = setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? 'Copied!' : 'Copy link'}
          </button>
          {typeof navigator.share === 'function' && (
            <button type="button" className="secondary" data-testid="share-link" onClick={() => void navigator.share({ title: 'IsaChess', text: 'Play IsaChess with me:', url: link }).catch(() => {})}>Share…</button>
          )}
          <button type="button" className="secondary" onClick={() => setGuide(true)} data-testid="home-guide">How the cards work</button>
          {guide && <CardGuideModal onClose={() => setGuide(false)} />}
          <Chat messages={chat} me={me} onSend={sendChat} />
        </main>
      );
    }
    case 'playing':
      return <Game view={conn.view} room={conn.room} send={send} rematch={rematch} chat={chat} me={me} sendChat={sendChat} lastError={lastError} errorKey={errorKey} clearError={clearError} />;
  }
}

export function App() {
  const [path, go] = usePath();
  const match = /^\/g\/([a-z0-9]+)\/?$/i.exec(path);
  if (match) return <GameRoute key={match[1]} gameId={match[1]} go={go} />;
  const note = new URLSearchParams(location.search).get('note') === 'gone' ? "That game doesn't exist any more." : undefined;
  return <Home note={note} go={go} />;
}
