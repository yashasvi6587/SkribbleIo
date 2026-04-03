import React, { useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';

interface LobbyProps {
  socket: Socket;
  onRoomJoined: (roomId: string) => void;
}

const Lobby: React.FC<LobbyProps> = ({ socket, onRoomJoined }) => {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [roomId, setRoomId] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [hostName, setHostName] = useState('');
  const [settings, setSettings] = useState({
    rounds: 3,
    drawTime: 60
  });
  const [error, setError] = useState('');

  useEffect(() => {
    socket.on('room_created', (data) => {
      onRoomJoined(data.roomId);
    });

    socket.on('error', (msg) => {
      setError(msg);
    });

    return () => {
      socket.off('room_created');
      socket.off('error');
    };
  }, [socket]);

  const createRoom = () => {
    if (!hostName.trim()) {
      return setError('Enter host name');
    }

    socket.emit('create_room', {
      hostName,
      settings
    });
  };

  const joinRoom = () => {
    if (!playerName.trim()) {
      return setError('Enter your name');
    }

    if (!roomId.trim()) {
      return setError('Enter room ID');
    }

    socket.emit('join_room', {
      roomId,
      playerName
    });

    onRoomJoined(roomId);
  };

  return (
    <div className="lobby-container">
      <h1>🎨 Skribbl.io Clone</h1>

      {/* SWITCH */}
      <div>
        <button onClick={() => setMode('create')}>
          Create Room
        </button>
        <button onClick={() => setMode('join')}>
          Join Room
        </button>
      </div>

      {/* ERROR */}
      {error && <div style={{ color: 'red' }}>{error}</div>}

      {/* CARD */}
      <div className="lobby-box">

        {/* CREATE */}
        {mode === 'create' && (
          <>
            <h3>Create Room</h3>

            <input
              placeholder="Host Name"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
            />

            <div style={{ marginTop: '10px' }}>
              <label>Rounds:</label><br />
              <input
                type="number"
                min="1"
                max="10"
                value={settings.rounds}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    rounds: +e.target.value
                  })
                }
              />
            </div>

            <div style={{ marginTop: '10px' }}>
              <label>Draw Time:</label><br />
              <input
                type="number"
                min="15"
                max="240"
                value={settings.drawTime}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    drawTime: +e.target.value
                  })
                }
              />
            </div>

            <button style={{ marginTop: '15px' }} onClick={createRoom}>
              🚀 Create Room
            </button>
          </>
        )}

        {/* JOIN */}
        {mode === 'join' && (
          <>
            <h3>Join Room</h3>

            <input
              placeholder="Room ID"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
            />

            <input
              placeholder="Your Name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              style={{ marginTop: '10px' }}
            />

            <button style={{ marginTop: '15px' }} onClick={joinRoom}>
              🎮 Join Room
            </button>
          </>
        )}

      </div>
    </div>
  );
};

export default Lobby;