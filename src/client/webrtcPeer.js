/**
 * Browser / Electron WebRTC Peer wrapper with ICE candidate buffering.
 */
export class WebRtcPeerClient {
  constructor({ iceServers = [{ urls: 'stun:stun.l.google.com:19302' }], onIceCandidate, onTrack }) {
    this.pc = new RTCPeerConnection({ iceServers });
    this.pendingCandidates = [];
    this.remoteDescriptionSet = false;

    this.pc.onicecandidate = (event) => {
      if (event.candidate && typeof onIceCandidate === 'function') {
        onIceCandidate(event.candidate);
      }
    };

    this.pc.ontrack = (event) => {
      if (typeof onTrack === 'function') {
        onTrack(event.streams[0]);
      }
    };
  }

  attachLocalStream(stream) {
    for (const track of stream.getTracks()) {
      this.pc.addTrack(track, stream);
    }
  }

  async createOffer() {
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    return offer;
  }

  async acceptOfferAndCreateAnswer(offer) {
    await this.pc.setRemoteDescription(new RTCSessionDescription(offer));
    this.remoteDescriptionSet = true;
    await this.flushPendingCandidates();

    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    return answer;
  }

  async acceptAnswer(answer) {
    await this.pc.setRemoteDescription(new RTCSessionDescription(answer));
    this.remoteDescriptionSet = true;
    await this.flushPendingCandidates();
  }

  async addIceCandidate(candidate) {
    if (!this.remoteDescriptionSet) {
      this.pendingCandidates.push(candidate);
      return;
    }
    await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
  }

  async flushPendingCandidates() {
    while (this.pendingCandidates.length > 0) {
      const candidate = this.pendingCandidates.shift();
      await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  close() {
    this.pc.close();
  }
}
