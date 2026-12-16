import type { GuestTransport, HostTransport } from "./session/transport";

// How a Room's page reaches the network: one per visit to a Room. The app's
// is PeerJS (`peer/peerNetwork.ts`), loaded only on `#/room/:id`; tests use
// an in-memory one. Nothing connects until a session opens the transport.

type RoomNetwork = {
	/** The side that takes the Room's id, so visitors can dial it. */
	host: (roomId: string) => HostTransport;
	/** The side that dials the Room's Host. */
	guest: (roomId: string) => GuestTransport;
};

export type { RoomNetwork };
