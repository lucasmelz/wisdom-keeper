// A browser may open the Room it hosts on two pages at once: its Host clicks
// the link it shared, say. Both would run the same game, and the Guest could
// land on either. So the page opened last takes the Room over.

/**
 * Takes the Room over from any other page of this browser that hosts it, and
 * calls `onTaken` once another page takes it over in turn. Returns a function
 * that stops listening.
 */
const takeRoomOver = (roomId: string, onTaken: () => void): (() => void) => {
	const pages = new BroadcastChannel(`wisdom-keeper-host-${roomId}`);
	pages.onmessage = onTaken;
	// The other pages hear this, and this one doesn't.
	pages.postMessage("taken over");
	return () => pages.close();
};

export { takeRoomOver };
