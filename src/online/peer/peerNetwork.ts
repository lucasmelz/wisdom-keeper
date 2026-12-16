import { type DataConnection, Peer, type PeerOptions } from "peerjs";
import { hostPeerToken } from "../../app/roomId";
import { browserClock } from "../browserClock";
import type { RoomNetwork } from "../network";
import type {
	Connection,
	ConnectionHandlers,
	GuestTransport,
	HostTransport,
	SignallingHandlers,
	TransportError,
} from "../session/transport";
import {
	dataChannel,
	leaveFlushFor,
	meteredRelay,
	relayGiveUpAfter,
	signallingServer,
	stunServers,
} from "./config";
import { createIceServers } from "./iceServers";

// The PeerJS adapter: a Room's network over PeerJS 1.5.5. Only `#/room/:id`
// loads this module, so PeerJS stays out of every other screen's bundle.
// The Room's id is the Host's peer id; a visitor dials it.

const clock = browserClock;

/** A PeerJS data connection as a session has it, and as its transport does. */
type Wired = {
	connection: Connection;
	/** The connection never opened: says why, unless that is said already. */
	fail: (kind: TransportError["kind"]) => void;
	/** Says nothing more to the session. */
	mute: () => void;
};

/**
 * Passes a data connection's events on to its handlers until it is over,
 * which they hear once.
 */
const wire = (data: DataConnection, handlers: ConnectionHandlers): Wired => {
	let opened = false;
	let over = false;
	const finish = (tell: () => void) => {
		if (over) return;
		over = true;
		data.close();
		tell();
	};
	const fail = (kind: TransportError["kind"]) =>
		finish(() => handlers.error({ kind }));
	const closed = () => (opened ? finish(handlers.close) : fail("failed"));

	data.on("open", () => {
		if (over) return;
		opened = true;
		handlers.open();
	});
	data.on("data", (message) => {
		if (!over) handlers.receive(message);
	});
	data.on("close", closed);
	data.on("error", () => {
		// Once open, an error that matters closes the connection too.
		if (!opened) closed();
	});
	data.on("iceStateChanged", (state) => {
		// PeerJS waits on for "failed", which takes the browser up to half a
		// minute. Dialling again is quicker than finding out.
		if (opened && state === "disconnected") closed();
	});

	return {
		connection: {
			send: (message) => {
				if (!over) void data.send(message);
			},
			close: () => {
				if (over) return;
				over = true;
				// PeerJS drops what it hasn't sent yet when it closes.
				if (opened) clock.setTimeout(() => data.close(), leaveFlushFor);
				else data.close();
			},
		},
		fail,
		mute: () => {
			over = true;
		},
	};
};

/**
 * This browser's place on the signalling server, under `id` if given. It
 * outlives a lost server: the same PeerJS peer goes back to it, so the
 * connections it has stay open.
 */
const createPeer = (
	iceServers: () => Promise<RTCIceServer[]>,
	/** Adds what one side listens to on each new peer. */
	listen: (peer: Peer) => void,
	{ id, token }: { id?: string; token?: string } = {},
) => {
	let peer: Peer | null = null;
	/** True once the server knew this peer: only then can it go back. */
	let known = false;
	let closed = false;
	let handlers: SignallingHandlers | null = null;

	const connect = (servers: RTCIceServer[]) => {
		if (closed) return;
		if (peer && known && !peer.destroyed) {
			peer.reconnect();
			return;
		}
		peer?.destroy();
		const options: PeerOptions = {
			...signallingServer,
			debug: 0,
			config: { iceServers: servers },
			// PeerJS makes up a token of its own unless given one.
			...(token === undefined ? {} : { token }),
		};
		const opened = id === undefined ? new Peer(options) : new Peer(id, options);
		peer = opened;
		known = false;
		opened.on("open", () => {
			known = true;
			handlers?.open();
		});
		// Follows every error that costs this peer the server.
		opened.on("disconnected", () => {
			if (peer === opened) handlers?.lost();
		});
		listen(opened);
	};

	return {
		get current() {
			return peer && !peer.disconnected ? peer : null;
		},
		open: (next: SignallingHandlers) => {
			handlers = next;
			void iceServers().then(connect);
		},
		close: () => {
			closed = true;
			handlers = null;
			// Gives up the id at once, and the connections once the last
			// message is out.
			peer?.disconnect();
			clock.setTimeout(() => peer?.destroy(), leaveFlushFor);
		},
	};
};

/** Takes the Host's side: every visitor's connection goes to the session. */
const hostTransport = (
	iceServers: () => Promise<RTCIceServer[]>,
	roomId: string,
): HostTransport => {
	const wired = new Set<Wired>();
	let accept: ((connection: Connection) => ConnectionHandlers) | null = null;
	const peer = createPeer(
		iceServers,
		(opened) =>
			opened.on("connection", (data) => {
				if (!accept) {
					data.close();
					return;
				}
				// The session gets the connection before the handlers exist.
				let mine: Wired | null = null;
				const handlers = accept({
					send: (message) => mine?.connection.send(message),
					close: () => mine?.connection.close(),
				});
				mine = wire(data, handlers);
				wired.add(mine);
			}),
		// The token gets a refreshed Host its id back at once, whatever the
		// server still thinks of the page before.
		{ id: roomId, token: hostPeerToken(roomId) },
	);
	return {
		open: (handlers) => {
			accept = handlers.accept;
			peer.open(handlers);
		},
		close: () => {
			accept = null;
			for (const each of wired) each.mute();
			peer.close();
		},
	};
};

/** A visitor's side: it dials the Room's Host. */
const guestTransport = (
	iceServers: () => Promise<RTCIceServer[]>,
	roomId: string,
): GuestTransport => {
	const wired = new Set<Wired>();
	/** The latest dial: a Host that isn't there is told there. */
	let latest: Wired | null = null;
	const peer = createPeer(iceServers, (opened) =>
		// PeerJS reports it on the peer, not on the connection.
		opened.on("error", (error) => {
			if (error.type === "peer-unavailable") latest?.fail("hostMissing");
		}),
	);
	return {
		open: peer.open,
		connect: (handlers) => {
			const { current } = peer;
			if (!current) {
				// The server went away a moment ago.
				clock.setTimeout(() => handlers.error({ kind: "failed" }), 0);
				return { send: () => {}, close: () => {} };
			}
			latest = wire(current.connect(roomId, dataChannel), handlers);
			wired.add(latest);
			return latest.connection;
		},
		close: () => {
			for (const each of wired) each.mute();
			peer.close();
		},
	};
};

/** A Room's network over PeerJS, for one visit. */
const createPeerNetwork = (): RoomNetwork => {
	const iceServers = createIceServers({
		stun: stunServers,
		relay: meteredRelay,
		giveUpAfter: relayGiveUpAfter,
		clock,
	});
	return {
		host: (roomId) => hostTransport(iceServers, roomId),
		guest: (roomId) => guestTransport(iceServers, roomId),
	};
};

export { createPeerNetwork };
