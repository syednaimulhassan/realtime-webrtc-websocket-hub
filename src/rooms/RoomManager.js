export class RoomManager {
  constructor() {
    /** @type {Map<string, Map<string, { send: (data: string) => void }>>} */
    this.rooms = new Map();
  }

  join(roomId, peerId, socket) {
    if (!roomId || !peerId) {
      throw new Error('roomId and peerId are required to join a room.');
    }

    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Map());
    }

    const room = this.rooms.get(roomId);
    const existingPeers = Array.from(room.keys());
    room.set(peerId, socket);

    this.broadcast(roomId, { type: 'peer-joined', roomId, peerId }, peerId);
    return existingPeers;
  }

  leave(roomId, peerId) {
    const room = this.rooms.get(roomId);
    if (!room || !room.has(peerId)) {
      return false;
    }

    room.delete(peerId);
    this.broadcast(roomId, { type: 'peer-left', roomId, peerId }, peerId);

    if (room.size === 0) {
      this.rooms.delete(roomId);
    }

    return true;
  }

  relay(roomId, fromPeerId, targetPeerId, signalType, payload) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return false;
    }

    const targetSocket = room.get(targetPeerId);
    if (!targetSocket) {
      return false;
    }

    targetSocket.send(
      JSON.stringify({
        type: signalType,
        roomId,
        from: fromPeerId,
        payload,
      })
    );

    return true;
  }

  broadcast(roomId, message, excludePeerId = null) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return 0;
    }

    const serialized = JSON.stringify(message);
    let delivered = 0;

    for (const [peerId, socket] of room.entries()) {
      if (peerId === excludePeerId) {
        continue;
      }
      socket.send(serialized);
      delivered += 1;
    }

    return delivered;
  }

  getRoomSize(roomId) {
    return this.rooms.get(roomId)?.size ?? 0;
  }
}
