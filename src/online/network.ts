import type { GuestTransport, HostTransport } from "./session/transport";

// How a Room's page reaches the network: one per browser tab and Room. The
// app's is PeerJS (`peer/peerNetwork.ts`), loaded only on `#/room/:id`; tests
// use an in-memory one.

type RoomNetwork = {
	/**
	 * Takes the Room's id on the signalling server, so visitors can dial it.
	 * Resolves with the Host's transport once the id is the Host's.
	 */
	openHost: (roomId: string) => Promise<HostTransport>;
	/**
	 * Reaches the signalling server as a visitor of the Room. Resolves with a
	 * transport that dials the Room's Host.
	 */
	openGuest: (roomId: string) => Promise<GuestTransport>;
	/** Leaves the network: closes every connection and gives up the id. */
	close: () => void;
};

export type { RoomNetwork };
