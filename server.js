const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const rooms = {};

io.on('connection', (socket) => {
  socket.on('joinRoom', ({ username, room }) => {
    username = String(username || 'Gamer').trim().slice(0, 20);
    room = String(room || 'Lobby').trim().slice(0, 20) || 'Lobby';

    socket.join(room);
    socket.data.username = username;
    socket.data.room = room;

    if (!rooms[room]) {
      rooms[room] = { users: [] };
    }
    if (!rooms[room].users.includes(username)) {
      rooms[room].users.push(username);
    }

    socket.emit('message', buildMessage('System', `Welcome to ${room}, ${username}!`));
    socket.to(room).emit('message', buildMessage('System', `${username} joined the room.`));
    io.to(room).emit('roomData', { room, users: rooms[room].users });
  });

  socket.on('sendMessage', (text) => {
    const username = socket.data.username;
    const room = socket.data.room;
    if (!username || !room || !text) return;

    io.to(room).emit('message', buildMessage(username, text, true));
  });

  socket.on('typing', (isTyping) => {
    const username = socket.data.username;
    const room = socket.data.room;
    if (!username || !room) return;
    socket.to(room).emit('typing', { username, isTyping });
  });

  socket.on('disconnect', () => {
    const username = socket.data.username;
    const room = socket.data.room;
    if (!username || !room || !rooms[room]) return;

    rooms[room].users = rooms[room].users.filter((user) => user !== username);
    socket.to(room).emit('message', buildMessage('System', `${username} left the room.`));
    io.to(room).emit('roomData', { room, users: rooms[room].users });

    if (rooms[room].users.length === 0) {
      delete rooms[room];
    }
  });
});

function buildMessage(user, text, isChat = false) {
  return {
    user,
    text,
    time: new Date().toLocaleTimeString(),
    isChat,
  };
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Gaming chat server running on http://localhost:${PORT}`);
});
