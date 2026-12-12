// Everything about how a Room reaches the network, in one place: the PeerJS
// signalling server and every timeout of a Room's connection. Tune them here
// after playtests.

/**
 * The public PeerJS signalling server (no server of our own). It only
 * introduces the two browsers; the game then runs peer to peer.
 */
const signallingServer = {
	host: "0.peerjs.com",
	port: 443,
	path: "/",
	secure: true,
} as const;

/**
 * Each Room connection is one ordered, reliable data channel carrying plain
 * JSON messages.
 */
const dataChannel = { reliable: true, serialization: "json" } as const;

/** How long the signalling server may take before "Still trying." shows. */
const signallingStillTryingAfter = 10_000;
/** How long the signalling server may take before Couldn't connect. */
const signallingGiveUpAfter = 60_000;
/** How long a new Guest keeps dialling the Host before Room not found. */
const newGuestGiveUpAfter = 15_000;
/** How often a rejoining Guest dials the Host again. */
const rejoinRedialEvery = 2_000;
/** How long a rejoining Guest keeps dialling before Room ended. */
const rejoinGiveUpAfter = 120_000;
/** How long a refreshed Host keeps reclaiming its Room's id before Room ended. */
const reclaimGiveUpAfter = 120_000;
/** How long a found peer connection may take to open before Couldn't connect. */
const peerOpenGiveUpAfter = 20_000;
/**
 * How long "Opponent reconnecting…" shows before the Keep waiting / End game
 * card. Keep waiting itself has no limit.
 */
const opponentGraceFor = 5_000;

export {
	dataChannel,
	newGuestGiveUpAfter,
	opponentGraceFor,
	peerOpenGiveUpAfter,
	reclaimGiveUpAfter,
	rejoinGiveUpAfter,
	rejoinRedialEvery,
	signallingGiveUpAfter,
	signallingServer,
	signallingStillTryingAfter,
};
