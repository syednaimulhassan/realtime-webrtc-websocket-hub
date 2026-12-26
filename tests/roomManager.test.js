import test from 'node:test';
import assert from 'node:assert/strict';
import { RoomManager } from '../src/rooms/RoomManager.js';

function createMockSocket() {
  const sent = [];
  return {
    sent,
    send(data) {
      sent.push(JSON.parse(data));
    },
  };
}

test('join registers peers and notifies existing room members', () => {
  const manager = new RoomManager();
  const sockA = createMockSocket();
  const sockB = createMockSocket();

  const existingForA = manager.join('room-1', 'peer-a', sockA);
  assert.deepEqual(existingForA, []);

  const existingForB = manager.join('room-1', 'peer-b', sockB);
  assert.deepEqual(existingForB, ['peer-a']);
  assert.equal(sockA.sent.length, 1);
  assert.equal(sockA.sent[0].type, 'peer-joined');
  assert.equal(sockA.sent[0].peerId, 'peer-b');
});

test('relay delivers WebRTC offer only to the target peer', () => {
  const manager = new RoomManager();
  const sockA = createMockSocket();
  const sockB = createMockSocket();
  const sockC = createMockSocket();

  manager.join('room-2', 'peer-a', sockA);
  manager.join('room-2', 'peer-b', sockB);
  manager.join('room-2', 'peer-c', sockC);
  sockB.sent.length = 0;
  sockC.sent.length = 0;

  const ok = manager.relay('room-2', 'peer-a', 'peer-b', 'offer', { sdp: 'v=0...' });
  assert.equal(ok, true);
  assert.equal(sockB.sent.length, 1);
  assert.equal(sockB.sent[0].type, 'offer');
  assert.equal(sockB.sent[0].from, 'peer-a');
  assert.equal(sockC.sent.length, 0);
});

test('leave removes empty rooms and broadcasts peer-left', () => {
  const manager = new RoomManager();
  const sockA = createMockSocket();
  const sockB = createMockSocket();

  manager.join('room-3', 'peer-a', sockA);
  manager.join('room-3', 'peer-b', sockB);
  sockA.sent.length = 0;

  assert.equal(manager.leave('room-3', 'peer-b'), true);
  assert.equal(sockA.sent[0].type, 'peer-left');
  assert.equal(manager.getRoomSize('room-3'), 1);

  assert.equal(manager.leave('room-3', 'peer-a'), true);
  assert.equal(manager.getRoomSize('room-3'), 0);
});
