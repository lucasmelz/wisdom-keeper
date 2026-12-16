// The seam between a Room's sessions and the network. The Host and Guest
// sessions talk only to these interfaces, so they run over PeerJS in the app
// and over an in-memory fake in tests. A transport makes one attempt at
// whatever it is asked; when to try again, and when to give up, is the
// session's to decide.

/** What a connection tells the session that owns it. */
type ConnectionHandlers = {
	/** The connection is ready: messages may be sent from now on. */
	open: () => void;
	/** A message arrived. It came over the wire, so check it before use. */
	receive: (data: unknown) => void;
	/** The connection closed, or was lost. Nothing follows. */
	close: () => void;
	/** The connection never opened. Nothing follows. */
	error: (error: TransportError) => void;
};

/**
 * Why a connection never opened:
 * - `hostMissing`: the signalling server knows no Host with this Room's id.
 * - `failed`: the Host is there, but the two browsers can't reach each other.
 */
type TransportError = { kind: "hostMissing" | "failed" };

/** One ordered, reliable channel between the Host and one visitor. */
type Connection = {
	/** Sends one message of plain, JSON-serializable data. */
	send: (message: unknown) => void;
	/**
	 * Closes the channel. Messages already sent are still delivered, and
	 * nothing more is heard from it.
	 */
	close: () => void;
};

/** What a transport says of the signalling server. */
type SignallingHandlers = {
	/** Reached: the two browsers may be introduced from now on. */
	open: () => void;
	/**
	 * Not reached, or lost again. Connections already open live on. Nothing
	 * follows until the session opens the transport again.
	 */
	lost: () => void;
};

/** The Host's side of the network: it takes the connections that come in. */
type HostTransport = {
	/**
	 * Takes the Room's id on the signalling server, and from then on every
	 * connection that comes in: `accept` is called for each one and returns
	 * the handlers for its events. Call it again after `lost` to try again.
	 */
	open: (
		handlers: SignallingHandlers & {
			accept: (connection: Connection) => ConnectionHandlers;
		},
	) => void;
	/** Leaves the network for good: closes every connection, gives up the id. */
	close: () => void;
};

/** A visitor's side of the network: it dials the Room's Host. */
type GuestTransport = {
	/** Reaches the signalling server. Call it again after `lost`. */
	open: (handlers: SignallingHandlers) => void;
	/** Dials the Host, once the signalling server is reached. */
	connect: (handlers: ConnectionHandlers) => Connection;
	/** Leaves the network for good, closing every connection. */
	close: () => void;
};

export type {
	Connection,
	ConnectionHandlers,
	GuestTransport,
	HostTransport,
	SignallingHandlers,
	TransportError,
};
