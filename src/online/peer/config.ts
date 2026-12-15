import type { RoomTimeouts } from "../session/clock";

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

/**
 * Metered's free TURN relay, for two browsers that can't reach each other
 * directly. Its domain and API key come from the environment at build time
 * (see the README). Both end up in the public bundle: the key opens one relay
 * credential and nothing else, and the account's Secret key is never used.
 * Without them a Room makes do with STUN.
 */
const meteredRelay = {
	domain: import.meta.env.VITE_METERED_DOMAIN,
	apiKey: import.meta.env.VITE_METERED_API_KEY,
};

/** Free STUN servers: each browser learns its own public address from them. */
const stunServers: RTCIceServer[] = [
	{ urls: "stun:stun.l.google.com:19302" },
	{ urls: "stun:stun.cloudflare.com:3478" },
];

/** How long Metered may take to answer before a Room does without its relay. */
const relayGiveUpAfter = 5_000;

/**
 * How long a page that leaves its Room keeps its connections, so its last
 * message still goes out.
 */
const leaveFlushFor = 1_000;

/** Every timeout of a Room's connection, in milliseconds. */
const roomTimeouts: RoomTimeouts = {
	/** How long the signalling server may take before "Still trying." shows. */
	signallingStillTryingAfter: 10_000,
	/** How long the signalling server may take before Couldn't connect. */
	signallingGiveUpAfter: 60_000,
	/** How soon the signalling server is tried again after it fails. */
	signallingRetryEvery: 2_000,
	/** How long a new Guest keeps dialling a missing Host before Room not found. */
	newGuestGiveUpAfter: 15_000,
	/** How long a found peer connection may take to open before Couldn't connect. */
	peerOpenGiveUpAfter: 20_000,
	/**
	 * How often a rejoining Guest dials the Host again, whatever became of the
	 * dials before; and how soon a new Guest does after a dial fails.
	 */
	rejoinRedialEvery: 2_000,
	/**
	 * How long a rejoining Guest keeps one dial on its way while it makes
	 * others: a slow network may take several seconds to open it.
	 */
	rejoinDialGiveUpAfter: 8_000,
	/** How long a rejoining Guest keeps dialling before Room ended. */
	rejoinGiveUpAfter: 120_000,
	/** How long a refreshed Host keeps reclaiming its Room's id before Room ended. */
	reclaimGiveUpAfter: 120_000,
	/**
	 * How long "Opponent reconnecting…" shows before the Keep waiting / End
	 * game card. Keep waiting itself has no limit.
	 */
	opponentGraceFor: 5_000,
	/**
	 * How long the Host may take to answer a Guest whose page is back in view
	 * before the Guest takes their connection for lost.
	 */
	wakeAnswerWithin: 3_000,
};

export {
	dataChannel,
	leaveFlushFor,
	meteredRelay,
	relayGiveUpAfter,
	roomTimeouts,
	signallingServer,
	stunServers,
};
