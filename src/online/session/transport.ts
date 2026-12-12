// The seam between a Room's sessions and the network. The Host and Guest
// sessions talk only to these interfaces, so they run over PeerJS in the app
// and over an in-memory fake in tests.

/** Something went wrong on a connection or with the network under it. */
type TransportError = { message: string };

/** What a connection tells the session that owns it. */
type ConnectionHandlers = {
	/** The connection is ready: messages may be sent from now on. */
	open: () => void;
	/** A message arrived. It came over the wire, so check it before use. */
	receive: (data: unknown) => void;
	/** The connection closed, from either end. Nothing follows. */
	close: () => void;
	error: (error: TransportError) => void;
};

/** One ordered, reliable channel between the Host and one visitor. */
type Connection = {
	/** Sends one message of plain, JSON-serializable data. */
	send: (message: unknown) => void;
	/** Closes the channel. Messages already sent are still delivered. */
	close: () => void;
};

/** The Host's side of the network: it takes the connections that come in. */
type HostTransport = {
	/**
	 * Starts taking connections. `accept` is called for each new one and
	 * returns the handlers for that connection's events.
	 */
	listen: (accept: (connection: Connection) => ConnectionHandlers) => void;
	/** Stops taking connections and closes every open one. */
	close: () => void;
};

/** A visitor's side of the network: it dials the Room's Host. */
type GuestTransport = {
	connect: (handlers: ConnectionHandlers) => Connection;
};

export type {
	Connection,
	ConnectionHandlers,
	GuestTransport,
	HostTransport,
	TransportError,
};
