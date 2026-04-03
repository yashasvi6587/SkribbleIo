import React, { useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import Canvas from './Canvas';
import Chat from './Chat';

interface Player {
  id: string;
  name: string;
  score: number;
}

interface GameProps {
  socket: Socket;
  roomId: string;
}

const Game: React.FC<GameProps> = ({ socket, roomId }) => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [drawerId, setDrawerId] = useState<string>('');
  const [isDrawer, setIsDrawer] = useState(false);
  const [word, setWord] = useState<string>('');
  const [wordOptions, setWordOptions] = useState<string[]>([]);
  const [phase, setPhase] = useState<'lobby' | 'game' | 'end'>('lobby');
  const [color, setColor] = useState('#000000');
  const [size, setSize] = useState(5);
  const [time, setTime] = useState(0);
  const [hint, setHint] = useState('');

  useEffect(() => {
    socket.on('player_joined', (data) => {
      setPlayers(data.players);
    });

    socket.on('round_start', (data) => {
      const amIDrawer = data.drawerId === socket.id;

      setDrawerId(data.drawerId);
      setIsDrawer(amIDrawer);
      setWord('');
      setHint('');
      setWordOptions(data.wordOptions || []);
      setTime(data.drawTime);
      setPhase('game');
    });

    socket.on('round_end', (data) => {
      setWord(data.word);

      setPlayers((prev) =>
        prev.map(p => {
          const updated = data.scores.find((s: any) => s.id === p.id);
          return updated ? { ...p, score: updated.score } : p;
        })
      );
    });

    socket.on('hint', (data) => {
      setHint(data.hint);
    });

    socket.on('game_over', (data) => {
      setPhase('end');
      alert(`🏆 Winner: ${data.winner}`);
    });

    return () => {
      socket.off('player_joined');
      socket.off('round_start');
      socket.off('round_end');
      socket.off('hint');
      socket.off('game_over');
    };
  }, [socket]);

  useEffect(() => {
    if (phase !== 'game') return;

    const interval = setInterval(() => {
      setTime((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [phase]);

  const startGame = () => {
    socket.emit('start_game');
  };

  const chooseWord = (selectedWord: string) => {
    setWord(selectedWord);
    socket.emit('word_chosen', { word: selectedWord });
    setWordOptions([]);
  };

  return (
    <div className="game-container">

      {/* LEFT SIDE */}
      <div className="game-left">

        <h2>Room: {roomId}</h2>

        {/* PLAYERS */}
        <div className="players">
          <h3>Players</h3>
          {players
            .sort((a, b) => b.score - a.score)
            .map((p) => (
              <div key={p.id} className="player">
                {p.name} — {p.score} pts
                {p.id === drawerId && ' 🎨'}
              </div>
            ))}
        </div>

        {/* LOBBY */}
        {phase === 'lobby' && (
          <button onClick={startGame}>Start Game</button>
        )}

        {/* GAME */}
        {phase === 'game' && (
          <>
            <div className="timer">⏱ {time}s</div>

            <div>
              Drawer: {players.find(p => p.id === drawerId)?.name}
            </div>

            {/* WORD */}
            {isDrawer && word && (
              <div className="word-box">✏️ {word}</div>
            )}

            {!isDrawer && (
              <div className="word-box">
                {hint || "_ _ _ _"}
              </div>
            )}

            {/* WORD OPTIONS */}
            {isDrawer && wordOptions.length > 0 && (
              <div>
                <h4>Choose a word:</h4>
                {wordOptions.map((w, i) => (
                  <button key={i} onClick={() => chooseWord(w)}>
                    {w}
                  </button>
                ))}
              </div>
            )}

            {/* TOOLS */}
            {isDrawer && (
              <div className="tools">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />

                <input
                  type="range"
                  min="1"
                  max="20"
                  value={size}
                  onChange={(e) => setSize(+e.target.value)}
                />
              </div>
            )}

            {/* CANVAS */}
            <Canvas
              socket={socket}
              isDrawer={isDrawer}
              color={color}
              size={size}
            />
          </>
        )}
      </div>

      {/* CHAT */}
      {phase === 'game' && (
        <Chat socket={socket} isDrawer={isDrawer} />
      )}

      {/* END */}
      {phase === 'end' && (
        <div className="game-over">
          <h2>🏆 Game Over</h2>
          {players
            .sort((a, b) => b.score - a.score)
            .map(p => (
              <div key={p.id}>
                {p.name}: {p.score}
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default Game;