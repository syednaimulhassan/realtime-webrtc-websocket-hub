import http from 'node:http';
import { WebSocketServer } from 'ws';
import { RoomManager } from './rooms/RoomManager.js';

const PORT = Number(process.env.PORT || 8080);
const HEARTBEAT_MS = 30_000;

const roomManager = new RoomManager();

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', activeRooms: roomManager.rooms.size }));
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws.isAlive = true;
  let currentRoomId = null;
  let currentPeerId = null;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON payload' }));
      return;
    }

    if (msg.type === 'join') {
      currentRoomId = String(msg.roomId || '');
      currentPeerId = String(msg.peerId || '');
      const peers = roomManager.join(currentRoomId, currentPeerId, ws);
      ws.send(JSON.stringify({ type: 'joined', roomId: currentRoomId, peers }));
      return;
    }

    if (['offer', 'answer', 'ice-candidate'].includes(msg.type) && currentRoomId && currentPeerId) {
      roomManager.relay(currentRoomId, currentPeerId, String(msg.target || ''), msg.type, msg.payload);
      return;
    }

    if (msg.type === 'chat' && currentRoomId && currentPeerId) {
      roomManager.broadcast(
        currentRoomId,
        { type: 'chat', from: currentPeerId, text: String(msg.text || ''), sentAt: new Date().toISOString() },
        currentPeerId
      );
    }
  });

  ws.on('close', () => {
    if (currentRoomId && currentPeerId) {
      roomManager.leave(currentRoomId, currentPeerId);
    }
  });
});

const heartbeatTimer = setInterval(() => {
  for (const client of wss.clients) {
    if (client.isAlive === false) {
      client.terminate();
      continue;
    }
    client.isAlive = false;
    client.ping();
  }
}, HEARTBEAT_MS);

wss.on('close', () => clearInterval(heartbeatTimer));

server.listen(PORT, () => {
  console.log(`WebRTC/WebSocket Signaling Hub listening on port ${PORT}`);
});
