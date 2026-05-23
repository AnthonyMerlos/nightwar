const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingTimeout: 60000,
  pingInterval: 25000
});

app.use(express.static(path.join(__dirname, 'public')));

const MAX_PLAYERS = 10;
const ROUND_DURATION = 5 * 60 * 1000; // 5 minutes

// Game rooms: map of roomId -> gameState
const rooms = {};

function createRoom(mapId) {
  return {
    mapId,
    players: {},
    bullets: {},
    bulletIdCounter: 0,
    kills: {},
    startTime: Date.now(),
    roundActive: true,
    roundTimer: null
  };
}

function getOrCreateRoom(mapId) {
  // Find a non-full room for this map, or create one
  for (const [rid, room] of Object.entries(rooms)) {
    if (room.mapId === mapId && Object.keys(room.players).length < MAX_PLAYERS && room.roundActive) {
      return rid;
    }
  }
  const rid = `room_${mapId}_${Date.now()}`;
  rooms[rid] = createRoom(mapId);
  startRoundTimer(rid);
  return rid;
}

function startRoundTimer(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  room.roundTimer = setTimeout(() => {
    endRound(roomId);
  }, ROUND_DURATION);
}

function endRound(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  room.roundActive = false;
  io.to(roomId).emit('roundEnd', { kills: room.kills });
  // Reset after 10s
  setTimeout(() => {
    if (rooms[roomId]) {
      const mapId = rooms[roomId].mapId;
      // Reset kills and players positions
      rooms[roomId].kills = {};
      for (const pid in rooms[roomId].players) {
        rooms[roomId].players[pid].kills = 0;
        rooms[roomId].players[pid].deaths = 0;
        rooms[roomId].players[pid].hp = 100;
      }
      rooms[roomId].bullets = {};
      rooms[roomId].roundActive = true;
      rooms[roomId].startTime = Date.now();
      io.to(roomId).emit('roundRestart', { players: rooms[roomId].players });
      startRoundTimer(roomId);
    }
  }, 10000);
}

io.on('connection', (socket) => {
  let currentRoom = null;
  let playerId = socket.id;

  socket.on('joinGame', ({ name, mapId, x, y, weapon, color }) => {
    const roomId = getOrCreateRoom(mapId);
    const room = rooms[roomId];
    if (Object.keys(room.players).length >= MAX_PLAYERS) {
      socket.emit('roomFull');
      return;
    }

    currentRoom = roomId;
    socket.join(roomId);

    room.players[playerId] = {
      id: playerId,
      name,
      x: x || 200,
      y: y || 200,
      angle: 0,
      hp: 100,
      maxHp: 100,
      kills: 0,
      deaths: 0,
      weapon: weapon || 'Pistola',
      color: color || '#e74c3c',
      alive: true,
      energy: 100
    };
    room.kills[playerId] = { name, kills: 0 };

    socket.emit('joinedRoom', {
      roomId,
      playerId,
      players: room.players,
      timeLeft: ROUND_DURATION - (Date.now() - room.startTime)
    });

    socket.to(roomId).emit('playerJoined', room.players[playerId]);
  });

  socket.on('playerMove', ({ x, y, angle, energy }) => {
    if (!currentRoom || !rooms[currentRoom]) return;
    const player = rooms[currentRoom].players[playerId];
    if (!player || !player.alive) return;
    player.x = x;
    player.y = y;
    player.angle = angle;
    player.energy = energy;
    socket.to(currentRoom).emit('playerMoved', { id: playerId, x, y, angle, energy });
  });

  socket.on('shoot', ({ x, y, angle, weapon }) => {
    if (!currentRoom || !rooms[currentRoom]) return;
    const room = rooms[currentRoom];
    const player = room.players[playerId];
    if (!player || !player.alive) return;

    const bulletId = `b_${playerId}_${room.bulletIdCounter++}`;
    const bullet = {
      id: bulletId,
      ownerId: playerId,
      ownerName: player.name,
      x, y, angle, weapon,
      created: Date.now()
    };
    room.bullets[bulletId] = bullet;
    io.to(currentRoom).emit('bulletFired', bullet);

    // Cleanup old bullets
    const now = Date.now();
    for (const bid in room.bullets) {
      if (now - room.bullets[bid].created > 3000) delete room.bullets[bid];
    }
  });

  socket.on('bulletHit', ({ targetId, damage, bulletId }) => {
    if (!currentRoom || !rooms[currentRoom]) return;
    const room = rooms[currentRoom];
    const target = room.players[targetId];
    const attacker = room.players[playerId];
    if (!target || !target.alive || !attacker) return;

    target.hp = Math.max(0, target.hp - damage);
    delete room.bullets[bulletId];

    io.to(currentRoom).emit('playerDamaged', { id: targetId, hp: target.hp, attackerId: playerId });

    if (target.hp <= 0) {
      target.alive = false;
      target.deaths++;
      attacker.kills++;
      if (!room.kills[playerId]) room.kills[playerId] = { name: attacker.name, kills: 0 };
      room.kills[playerId].kills = attacker.kills;

      const leaderboard = Object.values(room.kills).sort((a, b) => b.kills - a.kills);
      io.to(currentRoom).emit('playerKilled', {
        killerId: playerId,
        killerName: attacker.name,
        victimId: targetId,
        victimName: target.name,
        kills: attacker.kills,
        leaderboard
      });

      // Respawn after 3 seconds
      setTimeout(() => {
        if (!rooms[currentRoom]) return;
        target.hp = 100;
        target.alive = true;
        io.to(currentRoom).emit('playerRespawned', {
          id: targetId,
          hp: 100,
          alive: true
        });
      }, 3000);
    }
  });

  socket.on('disconnect', () => {
    if (!currentRoom || !rooms[currentRoom]) return;
    const room = rooms[currentRoom];
    delete room.players[playerId];
    delete room.kills[playerId];
    io.to(currentRoom).emit('playerLeft', { id: playerId });

    // Remove empty rooms
    if (Object.keys(room.players).length === 0) {
      if (room.roundTimer) clearTimeout(room.roundTimer);
      delete rooms[currentRoom];
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🔥 NightWar Server running on http://localhost:${PORT}\n`);
});
