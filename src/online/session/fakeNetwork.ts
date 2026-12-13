import type {
	Connection,
	ConnectionHandlers,
	GuestTransport,
	HostTransport,
} from "./transport";

// An in-memory network for testing Room sessions: one Host and any number of
// visitors. Nothing happens until `deliver()`, which runs every queued event
// (opens, messages, closes) in order, so a test decides exactly when the
// other side hears about something. Every message is copied through JSON on
// the way, as a real data channel would.

/** Which way a message went, and which visitor it went to or came from. */
type Direction =
	| { to: "host"; from: number }
	| { to: "visitor"; visitor: number };

type FakeNetworkOptions = {
	/** Called with each message as it is sent, before it is delivered. */
	watch?: (message: unknown, direction: Direction) => void;
	/** True for a message lost on the way: it is never delivered. */
	lose?: (message: unknown, direction: Direction) => boolean;
};

type FakeNetwork = {
	/** The Host's transport. There is one Host. */
	host: HostTransport;
	/** A new visitor's transport: each call is another browser. */
	visitor: () => GuestTransport;
	/** Runs every queued event, and any they queue in turn, until all is quiet. */
	deliver: () => void;
};

/** One end of a connection, as the fake sees it. */
type End = { handlers: ConnectionHandlers | null; closed: boolean };

const createFakeNetwork = ({
	watch,
	lose,
}: FakeNetworkOptions = {}): FakeNetwork => {
	const queue: (() => void)[] = [];
	let accept: ((connection: Connection) => ConnectionHandlers) | null = null;
	let visitors = 0;
	/** The Host's end of every connection made so far. */
	const hostConnections: Connection[] = [];

	/** A connection whose sends reach `to`, and whose close reaches it too. */
	const endpoint = (self: End, to: End, direction: Direction): Connection => ({
		send: (message) => {
			if (self.closed) return;
			watch?.(message, direction);
			if (lose?.(message, direction)) return;
			const copy = JSON.parse(JSON.stringify(message)) as unknown;
			queue.push(() => {
				if (!to.closed) to.handlers?.receive(copy);
			});
		},
		close: () => {
			if (self.closed) return;
			self.closed = true;
			queue.push(() => {
				if (to.closed) return;
				to.closed = true;
				to.handlers?.close();
			});
		},
	});

	const host: HostTransport = {
		listen: (onConnection) => {
			accept = onConnection;
		},
		close: () => {
			accept = null;
			for (const connection of hostConnections) connection.close();
		},
	};

	const visitor = (): GuestTransport => {
		const id = visitors++;
		return {
			connect: (handlers) => {
				const visitorEnd: End = { handlers, closed: false };
				const hostEnd: End = { handlers: null, closed: false };
				const toHost = endpoint(visitorEnd, hostEnd, { to: "host", from: id });
				const toVisitor = endpoint(hostEnd, visitorEnd, {
					to: "visitor",
					visitor: id,
				});
				hostConnections.push(toVisitor);
				queue.push(() => {
					if (accept === null) {
						// No Host is listening: the visitor's dial fails.
						visitorEnd.closed = true;
						handlers.error({ message: "The Host isn't there" });
						return;
					}
					hostEnd.handlers = accept(toVisitor);
					hostEnd.handlers.open();
					handlers.open();
				});
				return toHost;
			},
		};
	};

	const deliver = () => {
		for (let event = queue.shift(); event; event = queue.shift()) event();
	};

	return { host, visitor, deliver };
};

export { createFakeNetwork };
export type { Direction, FakeNetwork };
