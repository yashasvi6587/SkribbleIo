import { useState } from 'react';
import { io, Socket } from 'socket.io-client';
import Lobby from './components/Lobby';
import Game from './components/Game';
import './App.css';

// ✅ ENV BASED URL (important for deployment)
const SOCKET_URL =
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

// ✅ Better socket config
const socket: Socket = io(SOCKET_URL, {
  transports: ['websocket'],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000
});

function App() {
  const [screen, setScreen] = useState<'lobby' | 'game'>('lobby');
  const [roomId, setRoomId] = useState<string>('');

  const handleRoomJoined = (id: string) => {
    setRoomId(id);
    setScreen('game');
  };

  return (
    <div className="App">
      {screen === 'lobby' && (
        <Lobby socket={socket} onRoomJoined={handleRoomJoined} />
      )}

      {screen === 'game' && (
        <Game socket={socket} roomId={roomId} />
      )}
    </div>
  );
}

export default App;