const localVideo = document.getElementById('localVideo');
const remoteVideo = document.getElementById('remoteVideo');
const startCallButton = document.getElementById('startCall');
const endCallButton = document.getElementById('endCall');

const socket = io(); // Connect to the signaling server
let localStream;
let remoteStream;
let peerConnection;

// STUN server configuration for WebRTC
const configuration = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

// Get local video and audio stream
async function getLocalStream() {
    try {
        localStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
        });
        localVideo.srcObject = localStream;
    } catch (error) {
        console.error('Error accessing media devices.', error);
    }
}

// Initialize a call
async function startCall() {
    peerConnection = new RTCPeerConnection(configuration);

    // Add local stream tracks to the peer connection
    localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream);
    });

    // Handle remote stream
    peerConnection.ontrack = (event) => {
        remoteStream = remoteStream || new MediaStream();
        remoteStream.addTrack(event.track);
        remoteVideo.srcObject = remoteStream;
    };

    // Send ICE candidates to the other peer
    peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            socket.emit('ice-candidate', {
                target: targetId,
                candidate: event.candidate,
            });
        }
    };

    // Create and send offer
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    socket.emit('offer', { sdp: offer, target: targetId });
}

// Handle incoming offer
socket.on('offer', async (data) => {
    peerConnection = new RTCPeerConnection(configuration);

    // Add local stream tracks to the peer connection
    localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream);
    });

    // Set remote description and create an answer
    await peerConnection.setRemoteDescription(new RTCSessionDescription(data.sdp));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    // Send answer back to the caller
    socket.emit('answer', { sdp: answer, caller: data.caller });

    // Handle remote stream
    peerConnection.ontrack = (event) => {
        remoteStream = remoteStream || new MediaStream();
        remoteStream.addTrack(event.track);
        remoteVideo.srcObject = remoteStream;
    };

    // Handle incoming ICE candidates
    peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            socket.emit('ice-candidate', {
                target: data.caller,
                candidate: event.candidate,
            });
        }
    };
});

// Handle incoming answer
socket.on('answer', async (data) => {
    await peerConnection.setRemoteDescription(new RTCSessionDescription(data.sdp));
});

// Handle incoming ICE candidates
socket.on('ice-candidate', (data) => {
    const candidate = new RTCIceCandidate(data.candidate);
    peerConnection.addIceCandidate(candidate);
});

// End the call
function endCall() {
    peerConnection.close();
    peerConnection = null;
    remoteVideo.srcObject = null;
    console.log('Call ended.');
}

// Event listeners
startCallButton.addEventListener('click', async () => {
    await getLocalStream();
    startCall();
});

endCallButton.addEventListener('click', endCall);

// Initialize the local stream on page load
getLocalStream();
