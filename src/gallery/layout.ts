// Geometry shared by the Gallery's HTML grid and the 3D grid drawn behind it,
// so each name button sits exactly over its Card.

/** One grid cell in world units: a 5 × 7.5 Card plus room for its label. */
const cell = { width: 6, height: 9.5 } as const;

/** From a cell's top edge down to its Card's centre, in world units. */
const cardCentreFromTop = 0.5 + 7.5 / 2;

/** Grid columns for a width in CSS pixels: 3 on phones, up to 8 on wide desktops. */
const columnsFor = (width: number): number =>
	width < 480 ? 3 : width < 900 ? 4 : width < 1300 ? 6 : 8;

/** Where the Card at a place in the grid is drawn, in world units. */
const cardPosition = (index: number, columns: number): [number, number] => {
	const column = index % columns;
	const row = Math.floor(index / columns);
	return [
		(column - (columns - 1) / 2) * cell.width,
		-(row * cell.height + cardCentreFromTop),
	];
};

export { cardPosition, cell, columnsFor };
