// How a Room stands, in the words both its sessions use.

/**
 * Who couldn't be reached, when a session couldn't connect: the signalling
 * server, or the player on the other side.
 */
type Unreached = "server" | "opponent";

/**
 * Why a Room ended:
 * - `opponentEnded`: the opponent left in the middle of the game.
 * - `opponentLost`: the two sides didn't find each other again in time.
 * - `roomLost`: a refreshed Host couldn't get its Room's id back in time.
 */
type EndReason = "opponentEnded" | "opponentLost" | "roomLost";

/** What either session says of its connection, besides its status. */
type ConnectionReport = {
	/** True once the signalling server is slow enough to say so. */
	readonly stillTrying: boolean;
	/** Set when the status is `couldNotConnect`. */
	readonly unreached: Unreached | null;
	/** Set when the status is `ended`. */
	readonly endReason: EndReason | null;
	/**
	 * The page is in view again, after a phone was locked or another app used:
	 * timers and connections may have died unnoticed, so check them now.
	 */
	wake: () => void;
};

export type { ConnectionReport, EndReason, Unreached };
