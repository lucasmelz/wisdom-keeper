import { createStore } from "zustand/vanilla";

// How you look at the Versus table: how far in you have zoomed, and the
// point on the table (x, z) in the middle of the view. Zoomed out, the whole
// table shows and the view can't move; the further in, the further it can
// pan, out to the table's edges. The camera keeps its angle: zooming moves
// it straight towards the table, panning slides it across.

/** The furthest in the view zooms: close enough to read a Card on the table. */
const maxZoom = 2.5;

/** The middle of the view when the whole table shows. */
const home: [x: number, z: number] = [0, -1];

/**
 * How far from home the middle of the view can pan at full zoom: across,
 * towards the Computer's side and towards yours. Less when zoomed out less.
 */
const reach = { across: 7, far: 8, near: 7 };

type BoardView = {
	zoom: number;
	/** The point on the table (x, z) in the middle of the view. */
	target: [x: number, z: number];
};

const clamp = (value: number, low: number, high: number) =>
	Math.min(high, Math.max(low, value));

/** Keeps a view in bounds: zoomed between 1 and the most, on the table. */
const clampView = ({ zoom, target }: BoardView): BoardView => {
	const k = clamp(zoom, 1, maxZoom);
	const room = 1 - 1 / k;
	return {
		zoom: k,
		target: [
			clamp(
				target[0],
				home[0] - reach.across * room,
				home[0] + reach.across * room,
			),
			clamp(target[1], home[1] - reach.far * room, home[1] + reach.near * room),
		],
	};
};

/**
 * Zooms by a factor, keeping a point on the table where it shows on screen:
 * the point under the pointer, or the middle of the view.
 */
const zoomView = (
	view: BoardView,
	factor: number,
	anchor: [x: number, z: number] = view.target,
): BoardView => {
	const zoom = clamp(view.zoom * factor, 1, maxZoom);
	// The camera keeps its angle, so the anchor stays put on screen when the
	// middle of the view closes in on it as much as the view zooms.
	const keep = view.zoom / zoom;
	return clampView({
		zoom,
		target: [
			anchor[0] + (view.target[0] - anchor[0]) * keep,
			anchor[1] + (view.target[1] - anchor[1]) * keep,
		],
	});
};

const panView = (view: BoardView, dx: number, dz: number): BoardView =>
	clampView({
		zoom: view.zoom,
		target: [view.target[0] + dx, view.target[1] + dz],
	});

const homeView: BoardView = { zoom: 1, target: home };

/** True when the view is in from the whole table. */
const isZoomed = (view: BoardView) => view.zoom > 1.001;

type BoardViewStore = BoardView & {
	zoomBy: (factor: number, anchor?: [x: number, z: number]) => void;
	panBy: (dx: number, dz: number) => void;
	/** Back to the whole table. */
	reset: () => void;
};

const createBoardView = () =>
	createStore<BoardViewStore>()((set, get) => ({
		...homeView,
		zoomBy: (factor, anchor) => set(zoomView(get(), factor, anchor)),
		panBy: (dx, dz) => set(panView(get(), dx, dz)),
		reset: () => set(homeView),
	}));

/** How much one press of a zoom key or button zooms. */
const zoomStep = 1.25;

export {
	clampView,
	createBoardView,
	home,
	homeView,
	isZoomed,
	maxZoom,
	panView,
	zoomStep,
	zoomView,
};
export type { BoardView, BoardViewStore };
