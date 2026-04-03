const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const fs = require('fs');
const path = require('path');

const words = JSON.parse(fs.readFileSync('words.json'));

const app = express();
app.use(express.static(path.join(__dirname, '../dist')));

const server = http.createServer(app);

const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const rooms = {};

// ---------------- PLAYER ----------------
class Player {
  constructor(id, name) {
    this.id = id;
    this.name = name;
    this.score = 0;
  }
}

// ---------------- GAME ----------------
class Game {
  constructor(room) {
    this.room = room;
    this.words = words;
    this.currentRound = 0;
    this.currentDrawerIndex = -1;
    this.word = null;
    this.timer = null;
  }

  startRound() {
    if (this.currentRound >= this.room.settings.rounds) {
      return this.endGame();
    }

    this.currentDrawerIndex =
      (this.currentDrawerIndex + 1) % this.room.players.length;

    const drawer = this.room.players[this.currentDrawerIndex];

    const wordOptions = [
      this.selectWord(),
      this.selectWord(),
      this.selectWord()
    ];

    this.word = null; // wait for user selection

    this.room.broadcast('round_start', {
      drawerId: drawer.id,
      wordOptions,
      drawTime: this.room.settings.drawTime
    });
  }

  chooseWord(word) {
    this.word = word;
    this.startTimer();
    this.startHintTimer();
  }

  selectWord() {
    return this.words[Math.floor(Math.random() * this.words.length)];
  }

  startTimer() {
    this.timer = setTimeout(() => {
      this.endRound();
    }, this.room.settings.drawTime * 1000);
  }

  startHintTimer() {
    setTimeout(() => {
      if (!this.word) return;
      const hint = this.word[0] + " _ _ _";
      this.room.broadcast('hint', { hint });
    }, 20000);
  }

  endRound() {
    clearTimeout(this.timer);

    this.room.broadcast('round_end', {
      word: this.word,
      scores: this.room.players.map(p => ({
        id: p.id,
        score: p.score
      }))
    });

    this.currentRound++;

    setTimeout(() => {
      this.startRound();
    }, 3000);
  }

  endGame() {
    const winner = this.room.players.reduce((prev, curr) =>
      prev.score > curr.score ? prev : curr
    );

    this.room.broadcast('game_over', {
      winner: winner.name,
      leaderboard: [...this.room.players].sort((a, b) => b.score - a.score)
    });
  }

  guess(playerId, guess) {
    if (!this.word) return;

    if (guess.toLowerCase().trim() === this.word.toLowerCase()) {
      const player = this.room.players.find(p => p.id === playerId);

      if (!player) return;

      player.score += 10;

      this.room.broadcast('guess_result', {
        correct: true,
        playerId,
        playerName: player.name,
        points: 10
      });

      this.endRound();
    } else {
      this.room.broadcast('guess_result', {
        correct: false,
        playerId
      });
    }
  }
}

// ---------------- ROOM ----------------
class Room {
  constructor(id, hostId, settings) {
    this.id = id;
    this.hostId = hostId;
    this.players = [];
    this.settings = settings;
    this.game = new Game(this);
  }

  addPlayer(player) {
    this.players.push(player);
  }

  removePlayer(playerId) {
    this.players = this.players.filter(p => p.id !== playerId);

    if (this.players.length === 0) {
      delete rooms[this.id];
    }
  }

  broadcast(event, data) {
    io.to(this.id).emit(event, data);
  }

  startGame() {
    this.game.startRound();
  }
}

// ---------------- HELPERS ----------------
function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

// ---------------- SOCKET ----------------
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // CREATE ROOM
  socket.on('create_room', (data) => {
    const roomId = generateId();

    const room = new Room(
      roomId,
      socket.id,
      data.settings || { rounds: 3, drawTime: 60 }
    );

    rooms[roomId] = room;

    socket.join(roomId);
    socket.roomId = roomId;

    room.addPlayer(new Player(socket.id, data.hostName));

    socket.emit('room_created', { roomId });

    room.broadcast('player_joined', { players: room.players });
  });

  // JOIN ROOM
  socket.on('join_room', (data) => {
    const room = rooms[data.roomId];

    if (!room) {
      return socket.emit('error', 'Room not found');
    }

    socket.join(data.roomId);
    socket.roomId = data.roomId;

    room.addPlayer(new Player(socket.id, data.playerName));

    room.broadcast('player_joined', { players: room.players });
  });

  // START GAME
  socket.on('start_game', () => {
    const room = rooms[socket.roomId];

    if (room && room.hostId === socket.id) {
      room.startGame();
    }
  });

  // WORD CHOSEN
  socket.on('word_chosen', (data) => {
    const room = rooms[socket.roomId];
    if (room) {
      room.game.chooseWord(data.word);
    }
  });

  // DRAWING
  socket.on('draw_start', (data) => {
    const room = rooms[socket.roomId];
    if (room) {
      socket.to(room.id).emit('draw_data', { type: 'start', ...data });
    }
  });

  socket.on('draw_move', (data) => {
    const room = rooms[socket.roomId];
    if (room) {
      socket.to(room.id).emit('draw_data', { type: 'move', ...data });
    }
  });

  socket.on('draw_end', () => {
    const room = rooms[socket.roomId];
    if (room) {
      socket.to(room.id).emit('draw_data', { type: 'end' });
    }
  });

  // CHAT
  socket.on('chat', (data) => {
    const room = rooms[socket.roomId];
    if (room) {
      const player = room.players.find(p => p.id === socket.id);

      room.broadcast('chat_message', {
        playerId: socket.id,
        playerName: player?.name || "Unknown",
        text: data.text
      });
    }
  });

  // GUESS
  socket.on('guess', (data) => {
    const room = rooms[socket.roomId];
    if (room) {
      room.game.guess(socket.id, data.text);
    }
  });

  // DISCONNECT
  socket.on('disconnect', () => {
    const room = rooms[socket.roomId];

    if (room) {
      room.removePlayer(socket.id);

      room.broadcast('player_left', {
        playerId: socket.id,
        players: room.players
      });
    }

    console.log('User disconnected:', socket.id);
  });
});

// ---------------- SERVER ----------------
server.listen(3000, () => {
  console.log('🚀 Server running on port 3000');
});