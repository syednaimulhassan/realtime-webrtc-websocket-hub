# Real-Time WebRTC & WebSocket Signaling Hub

[![Node.js CI](https://github.com/syednaimulhassan/realtime-webrtc-websocket-hub/actions/workflows/ci.yml/badge.svg)](https://github.com/syednaimulhassan/realtime-webrtc-websocket-hub/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![WebSockets](https://img.shields.io/badge/Protocol-WebSockets-0EA5E9)](#architecture)
[![WebRTC](https://img.shields.io/badge/Media-WebRTC%20P2P-F97316)](#architecture)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A lightweight, clean-architecture **WebSocket & WebRTC Signaling Server** built with Node.js for real-time audio/video rooms, presence tracking, and low-latency peer-to-peer data channels.

---

## Architecture

```mermaid
sequenceDiagram
    participant PeerA as Peer A (Browser / Electron)
    participant Hub as WebSocket Signaling Hub
    participant PeerB as Peer B (Browser / Electron)

    PeerA->>Hub: join { roomId, peerId }
    PeerB->>Hub: join { roomId, peerId }
    Hub-->>PeerA: peer-joined { peerId: PeerB }
    PeerA->>Hub: offer (SDP) -> target: PeerB
    Hub->>PeerB: offer (SDP) from PeerA
    PeerB->>Hub: answer (SDP) -> target: PeerA
    Hub->>PeerA: answer (SDP) from PeerB
    PeerA-->>PeerB: ICE Candidates (via Hub)
    PeerA<-->PeerB: Direct Encrypted WebRTC Media / DataChannel
```

### Highlights
- **Room-Scoped Isolation**: Peers only receive presence and signaling events within their joined room.
- **Heartbeat Presence Guard**: Ping/pong liveness checks automatically evict stale sockets and broadcast `peer-left`.
- **Buffered ICE Candidate Queue**: Client-side `WebRtcPeerClient` buffers remote ICE candidates until `setRemoteDescription` completes to prevent race conditions.
- **Zero-Dependency Unit Tests**: Built with Node.js native `node:test` and `node:assert/strict`.

---

## Project Structure

```text
src/
├── server.js               # HTTP + WebSocket signaling server with heartbeat
├── rooms/
│   └── RoomManager.js      # Room registry, presence, and targeted relay logic
└── client/
    └── webrtcPeer.js       # Browser/Electron RTCPeerConnection manager
tests/
└── roomManager.test.js     # Native Node.js unit tests
```

---

## Quick Start

```bash
npm install
npm start

# Run unit tests (Node.js 20+ native test runner)
npm test
```

---

## Author

**Syed Naim Ul Hassan** — Full-Stack Software Engineer at [NSM Limited](https://nsmlimited.com)  
GitHub: [@syednaimulhassan](https://github.com/syednaimulhassan)
