import type {
	Connection,
	ConnectionHandlers,
	GuestTransport,
	HostTransport,
	SignallingHandlers,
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
	/**
	 * Runs the signalling server's answers, instead of `deliver()`: a Room's
	 * page gets them at once, on the next microtask.
	 */
	signal?: (answer: () => void) => void;
};

type FakeNetwork = {
	/** The Host's transport, on the first page that hosts the Room. */
	host: HostTransport;
	/** The Host's transport on another page, such as the same one refreshed. */
	hostPage: () => HostTransport;
	/** A new visitor's transport: each call is another page. */
	visitor: () => GuestTransport;
	/** Runs every queued event, and any they queue in turn, until all is quiet. */
	deliver: () => void;
	/**
	 * How the signalling server takes whoever opens a transport: it answers,
	 * never answers, or turns them away.
	 */
	signalling: "answers" | "silent" | "refuses";
	/** True while browsers find each other but their connection never opens. */
	blocked: boolean;
	/** Everyone loses the signalling server. Open connections live on. */
	loseSignalling: () => void;
	/** Every connection drops, and both its ends hear of it. */
	cut: () => void;
	/**
	 * The page with this transport goes away without a word, as in a refresh:
	 * it hears nothing more, and the other ends of its connections close.
	 */
	vanish: (transport: HostTransport | GuestTransport) => void;
};

/** One browser tab on the network. */
type Page = {
	gone: boolean;
	signalling: SignallingHandlers | null;
	/** Both ends of each of its connections, its own first. */
	connections: [own: End, other: End][];
};

/** One end of a connection, as the fake sees it. */
type End = { handlers: ConnectionHandlers | null; closed: boolean };

const createFakeNetwork = ({
	watch,
	lose,
	signal,
}: FakeNetworkOptions = {}): FakeNetwork => {
	const queue: (() => void)[] = [];
	const later = (event: () => void) => {
		queue.push(event);
	};
	const pages = new Map<HostTransport | GuestTransport, Page>();
	/** The page that has the Room's id, and takes its connections. */
	let hosting: {
		page: Page;
		accept: (connection: Connection) => ConnectionHandlers;
	} | null = null;
	let visitors = 0;

	/** Closes one end, then tells it. */
	const closeEnd = (end: End) =>
		later(() => {
			if (end.closed) return;
			end.closed = true;
			end.handlers?.close();
		});

	/** A connection whose sends reach `to`, and whose close reaches it too. */
	const endpoint = (self: End, to: End, direction: Direction): Connection => ({
		send: (message) => {
			if (self.closed) return;
			watch?.(message, direction);
			if (lose?.(message, direction)) return;
			const copy = JSON.parse(JSON.stringify(message)) as unknown;
			later(() => {
				if (!to.closed) to.handlers?.receive(copy);
			});
		},
		close: () => {
			if (self.closed) return;
			self.closed = true;
			closeEnd(to);
		},
	});

	/** Puts a page on the signalling server, or not, as `signalling` says. */
	const reach = (
		page: Page,
		handlers: SignallingHandlers,
		reached: () => void,
	) => {
		if (network.signalling === "silent") return;
		const refused = network.signalling === "refuses";
		(signal ?? later)(() => {
			if (page.gone) return;
			if (refused) {
				handlers.lost();
				return;
			}
			page.signalling = handlers;
			reached();
			handlers.open();
		});
	};

	/** Takes a page off the network. Its own ends hear nothing more. */
	const leave = (page: Page) => {
		page.gone = true;
		page.signalling = null;
		if (hosting?.page === page) hosting = null;
		for (const [own, other] of page.connections) {
			if (own.closed) continue;
			own.closed = true;
			closeEnd(other);
		}
	};

	const newPage = (): Page => ({
		gone: false,
		signalling: null,
		connections: [],
	});

	const hostPage = (): HostTransport => {
		const page = newPage();
		const transport: HostTransport = {
			open: (handlers) =>
				reach(page, handlers, () => {
					hosting = { page, accept: handlers.accept };
				}),
			close: () => leave(page),
		};
		pages.set(transport, page);
		return transport;
	};

	const visitor = (): GuestTransport => {
		const id = visitors++;
		const page = newPage();
		const transport: GuestTransport = {
			open: (handlers) => reach(page, handlers, () => {}),
			connect: (handlers) => {
				const visitorEnd: End = { handlers, closed: false };
				const hostEnd: End = { handlers: null, closed: false };
				const toHost = endpoint(visitorEnd, hostEnd, { to: "host", from: id });
				const toVisitor = endpoint(hostEnd, visitorEnd, {
					to: "visitor",
					visitor: id,
				});
				page.connections.push([visitorEnd, hostEnd]);
				later(() => {
					if (visitorEnd.closed) return;
					if (hosting === null) {
						visitorEnd.closed = true;
						handlers.error({ kind: "hostMissing" });
						return;
					}
					hosting.page.connections.push([hostEnd, visitorEnd]);
					hostEnd.handlers = hosting.accept(toVisitor);
					if (network.blocked) return;
					hostEnd.handlers.open();
					handlers.open();
				});
				return toHost;
			},
			close: () => leave(page),
		};
		pages.set(transport, page);
		return transport;
	};

	const network: FakeNetwork = {
		host: hostPage(),
		hostPage,
		visitor,
		deliver: () => {
			for (let event = queue.shift(); event; event = queue.shift()) event();
		},
		signalling: "answers",
		blocked: false,
		loseSignalling: () => {
			hosting = null;
			for (const page of pages.values()) {
				const { signalling } = page;
				page.signalling = null;
				if (signalling) (signal ?? later)(() => signalling.lost());
			}
		},
		cut: () => {
			for (const page of pages.values())
				for (const ends of page.connections) ends.forEach(closeEnd);
		},
		vanish: (transport) => {
			const page = pages.get(transport);
			if (page) leave(page);
		},
	};
	return network;
};

export { createFakeNetwork };
export type { Direction, FakeNetwork };
