import { describe, expect, it } from "vitest";
import {
	createBoardView,
	home,
	homeView,
	isZoomed,
	maxZoom,
	panView,
	zoomView,
} from "./boardView";

describe("the board view", () => {
	it("starts on the whole table", () => {
		const view = createBoardView().getState();
		expect(view.zoom).toBe(1);
		expect(view.target).toEqual(home);
		expect(isZoomed(view)).toBe(false);
	});

	it("zooms in no further than the most, and out no further than the table", () => {
		expect(zoomView(homeView, 10).zoom).toBe(maxZoom);
		expect(zoomView(homeView, 0.5).zoom).toBe(1);
	});

	it("keeps the point it zooms on where it shows on screen", () => {
		// The camera keeps its angle, so a point stays put on screen when its
		// offset from the middle of the view shrinks as much as the view zooms.
		const anchor: [number, number] = [2, 1];
		const zoomed = zoomView(homeView, 2, anchor);
		const before = [anchor[0] - home[0], anchor[1] - home[1]];
		const after = [anchor[0] - zoomed.target[0], anchor[1] - zoomed.target[1]];
		expect(after[0]).toBeCloseTo((before[0] ?? 0) / 2);
		expect(after[1]).toBeCloseTo((before[1] ?? 0) / 2);
	});

	it("can't pan while the whole table shows", () => {
		expect(panView(homeView, 3, -2).target).toEqual(home);
	});

	it("pans when zoomed, as far as the table's edges", () => {
		const zoomed = zoomView(homeView, maxZoom);
		expect(panView(zoomed, 1, 1).target).toEqual([1, 0]);
		const far = panView(zoomed, -100, -100).target;
		expect(far[0]).toBeGreaterThan(-8);
		expect(far[1]).toBeGreaterThan(-10);
	});

	it("goes back to the whole table on reset", () => {
		const store = createBoardView();
		store.getState().zoomBy(2, [3, 2]);
		expect(isZoomed(store.getState())).toBe(true);
		store.getState().reset();
		expect(store.getState().zoom).toBe(1);
		expect(store.getState().target).toEqual(home);
	});
});
