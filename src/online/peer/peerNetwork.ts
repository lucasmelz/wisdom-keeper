import { type DataConnection, Peer } from "peerjs";
import type { RoomNetwork } from "../network";
import type {
	Connection,
	ConnectionHandlers,
	GuestTransport,
	HostTransport,
} from "../session/transport";
import { dataChannel, signallingServer } from "./config";

// The PeerJS adapter: a Room's network over PeerJS 1.5.5. Only `#/room/:id`
// loads this module, so PeerJS stays out of every other screen's bundle.
// The Room's id is the Host's peer id; a visitor dials it.

/** Passes a PeerJS data connection's events on to a session's handlers. */
const wire = (connection: DataConnection, handlers: ConnectionHandlers) => {
	connection.on("open", handlers.open);
	connection.on("data", handlers.receive);
	connection.on("close", handlers.close);
	connection.on("error", (error) => handlers.error({ message: error.message }));
};

const connectionOf = (connection: DataConnection): Connection => ({
	send: (message) => {
		void connection.send(message);
	},
	close: () => connection.close(),
});

/** Takes the Host's side: every visitor's connection goes to the session. */
const hostTransport = (peer: Peer): HostTransport => {
	const open = new Set<DataConnection>();
	let listening = false;
	return {
		listen: (accept) => {
			listening = true;
			peer.on("connection", (connection) => {
				if (!listening) {
					connection.close();
					return;
				}
				open.add(connection);
				connection.on("close", () => open.delete(connection));
				wire(connection, accept(connectionOf(connection)));
			});
		},
		close: () => {
			listening = false;
			for (const connection of open) connection.close();
			open.clear();
		},
	};
};

/** A visitor's side: one connection to the Room's Host. */
const guestTransport = (peer: Peer, roomId: string): GuestTransport => {
	/** The latest connection's handlers: a Host that isn't there is told there. */
	let dialling: ConnectionHandlers | null = null;
	// A Host that isn't there is reported on the peer, not the connection.
	peer.on("error", (error) => {
		if (error.type === "peer-unavailable")
			dialling?.error({ message: error.message });
	});
	return {
		connect: (handlers) => {
			dialling = handlers;
			const connection = peer.connect(roomId, dataChannel);
			wire(connection, handlers);
			return connectionOf(connection);
		},
	};
};

/** A Room's network over PeerJS, for one browser tab. */
const createPeerNetwork = (): RoomNetwork => {
	let peer: Peer | null = null;
	let closed = false;

	/** Reaches the signalling server, under `id` if given. */
	const openPeer = (id?: string) =>
		new Promise<Peer>((resolve, reject) => {
			if (closed) {
				reject(new Error("The Room's network is closed"));
				return;
			}
			const options = { ...signallingServer, debug: 0 as const };
			const opened =
				id === undefined ? new Peer(options) : new Peer(id, options);
			peer = opened;
			opened.once("open", () => resolve(opened));
			// An error before the id is ours: the server, the network or the id.
			opened.once("error", reject);
		});

	return {
		openHost: async (roomId) => hostTransport(await openPeer(roomId)),
		openGuest: async (roomId) => guestTransport(await openPeer(), roomId),
		close: () => {
			closed = true;
			peer?.destroy();
		},
	};
};

export { createPeerNetwork };
