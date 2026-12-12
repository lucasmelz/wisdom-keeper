import { type CardId, cards, getCard, membersOf } from "../cards";
import { type PlayerView, type Seat, otherSeat } from "../engine";

// Where every Card sits on the Versus table, in world units: the table is
// the x–z plane with y up, you sit at +z and the Computer at −z. A Card is
// 5 × 7.5 units before its scale.

type Vec3 = [number, number, number];

/** A Card's place: where it is, how it is turned and how big it is. */
type Place = { position: Vec3; rotation: Vec3; scale: number };

/** A rectangle on the table, such as the one around an Area's columns. */
type Outline = { centre: Vec3; width: number; depth: number };

/**
 * One School column of an Area, with its progress towards a Complete School
 * for the label under it, such as "Ionian ◆ 1/3".
 */
type Column = {
	school: CardId;
	/** True when the School Card itself is in the Area. */
	hasSchool: boolean;
	/** The School's Philosophers in the Area, out of all of them. */
	philosophers: number;
	of: number;
	/** Where its label sits: under the column's last Card. */
	label: Vec3;
};

/** Where a dragged Card can be dropped. */
type DropZone = "hand" | "area" | "discards";

/** Lying on the table face up, its top towards the far side. */
const faceUp: Vec3 = [-Math.PI / 2, 0, 0];
/** Lying on the table face down, its back up. */
const faceDown: Vec3 = [Math.PI / 2, 0, 0];

/** The scale of a Card on the table: 1.3 × 1.95 units. */
const tableScale = 0.26;
const cardDepth = 7.5 * tableScale;
const handScale = 0.25;
/** The Computer's Hand is drawn small, at the far edge. */
const opponentHandScale = 0.17;
/** How far each Card in a School column sits below the one before. */
const columnStep = 0.38;
/** How far a column's label sits below the near edge of its last Card. */
const columnLabelGap = 0.22;
/** The room a column's label takes inside its Area's outline. */
const columnLabelDepth = 0.35;
const columnGap = 1.9;

const middleZ = -0.9;
const deck: Place = {
	position: [-3.4, 0.2, middleZ],
	rotation: faceDown,
	scale: tableScale,
};
const agoraSlot = (slot: number): Place => ({
	position: [-0.8 + slot * 1.86, 0.02, middleZ],
	rotation: faceUp,
	scale: tableScale,
});
const discardPile: Place = {
	position: [5.2, 0.02, middleZ],
	rotation: faceUp,
	scale: tableScale,
};

/** The first Card of each Area's School columns. */
const areaTop: Record<"you" | "opponent", number> = {
	you: 1.9,
	opponent: -5.9,
};

/** Where the Computer's hidden Hand sits. */
const opponentHandCentre: Place = {
	position: [0, 0.02, -8.5],
	rotation: faceDown,
	scale: opponentHandScale,
};

/** Where the table's HTML labels sit, as points on the table. */
const labelAnchors = {
	deck: [deck.position[0], 0, middleZ + cardDepth / 2 + 0.35] as Vec3,
	agora: [
		agoraSlot(0).position[0] - 0.3,
		0,
		middleZ - cardDepth / 2 - 0.3,
	] as Vec3,
	agoraKey: (slot: number): Vec3 => [
		agoraSlot(slot).position[0],
		0,
		middleZ + cardDepth / 2 + 0.4,
	],
	discards: [
		discardPile.position[0],
		0,
		middleZ + cardDepth / 2 + 0.35,
	] as Vec3,
};

const schoolOrder: CardId[] = cards
	.filter((card) => card.kind === "school")
	.map((card) => card.id);

const kindOrder = { school: 0, philosopher: 1, idea: 2 } as const;

const schoolOf = (id: CardId): CardId => {
	const card = getCard(id);
	if (!card) throw new Error(`Unknown Card "${id}"`);
	return card.kind === "school" ? card.id : card.school;
};

/**
 * An Area in School columns: the School, then its Philosophers, then its
 * Ideas, each overlapping the one before so every title shows.
 */
const areaPlaces = (
	area: CardId[],
	side: "you" | "opponent",
): { places: Map<CardId, Place>; outline: Outline; columns: Column[] } => {
	const places = new Map<CardId, Place>();
	const columns = schoolOrder
		.map((school) =>
			area
				.filter((id) => schoolOf(id) === school)
				.sort((a, b) => {
					const kindA = getCard(a)?.kind ?? "idea";
					const kindB = getCard(b)?.kind ?? "idea";
					return kindOrder[kindA] - kindOrder[kindB];
				}),
		)
		.filter((column) => column.length > 0);
	const labelled = columns.map((column, index): Column => {
		const x = (index - (columns.length - 1) / 2) * columnGap;
		column.forEach((id, row) => {
			places.set(id, {
				position: [x, 0.02 + row * 0.004, areaTop[side] + row * columnStep],
				rotation: faceUp,
				scale: tableScale,
			});
		});
		const school = schoolOf(column[0] as CardId);
		const members = membersOf(school);
		return {
			school,
			hasSchool: column.includes(school),
			philosophers: members.filter((id) => column.includes(id)).length,
			of: members.length,
			label: [
				x,
				0,
				areaTop[side] +
					(column.length - 1) * columnStep +
					cardDepth / 2 +
					columnLabelGap,
			],
		};
	});
	const rows = Math.max(1, ...columns.map((column) => column.length));
	const width = Math.max(2, columns.length) * columnGap + 0.6;
	const depth =
		(rows - 1) * columnStep +
		cardDepth +
		0.5 +
		(columns.length > 0 ? columnLabelDepth : 0);
	/** The Area's outline around its columns, at least two columns wide. */
	const outline: Outline = {
		centre: [0, 0, areaTop[side] - cardDepth / 2 - 0.25 + depth / 2],
		width,
		depth,
	};
	return { places, outline, columns: labelled };
};

/** Your Hand, fanned near the bottom of the view and turned to face you. */
const handPlace = (index: number, size: number, lifted: boolean): Place => {
	const offset = index - (size - 1) / 2;
	const spread = size > 6 ? 0.98 : 1.12;
	return {
		position: [
			offset * spread,
			0.9 - offset * offset * 0.03 + index * 0.012 + (lifted ? 0.45 : 0),
			6.1 + (lifted ? -0.4 : 0),
		],
		rotation: [-1.15, 0, lifted ? 0 : -offset * 0.05],
		scale: handScale,
	};
};

/** One of the Computer's hidden Hand Cards. */
const opponentHandPlace = (index: number, size: number): Place => {
	const offset = index - (size - 1) / 2;
	const [x, y, z] = opponentHandCentre.position;
	return {
		position: [
			x + offset * 0.58,
			y + index * 0.004,
			z + offset * offset * 0.03,
		],
		rotation: [faceDown[0], faceDown[1], faceDown[2] + offset * 0.07],
		scale: opponentHandScale,
	};
};

type TableLayout = {
	/** Every face-up Card you can see, and your own Hand. */
	cards: Map<CardId, Place>;
	/** The Computer's hidden Hand, as many backs as it holds. */
	opponentHand: Place[];
	/** Each Area's outline: yours is where a lifted Card can be played. */
	areas: Record<"you" | "opponent", Outline>;
	/** Each Area's School columns, in the order they are laid out. */
	columns: Record<"you" | "opponent", Column[]>;
	/** Where a dragged Card can land, a little wider than what it lands on. */
	zones: Record<DropZone, Outline>;
};

/** Widens an outline by a margin on every side. */
const widen = (outline: Outline, margin: number): Outline => ({
	centre: outline.centre,
	width: outline.width + 2 * margin,
	depth: outline.depth + 2 * margin,
});

/** An outline from its edges: left, right, far and near. */
const outlineFrom = (
	left: number,
	right: number,
	far: number,
	near: number,
): Outline => ({
	centre: [(left + right) / 2, 0, (far + near) / 2],
	width: right - left,
	depth: near - far,
});

/**
 * The drop zones: your Area, the discard pile, and your Hand, which takes
 * everything nearer than your Area, out to the bottom of the view.
 */
const dropZones = (area: Outline): Record<DropZone, Outline> => {
	const areaZone = widen(area, 0.5);
	const areaNear = areaZone.centre[2] + areaZone.depth / 2;
	const [x, , z] = discardPile.position;
	const pileWidth = 5 * tableScale;
	return {
		area: areaZone,
		hand: outlineFrom(-7, 7, Math.max(areaNear, 4.6), 14),
		discards: widen(
			{ centre: [x, 0, z], width: pileWidth, depth: cardDepth },
			0.4,
		),
	};
};

const contains = (outline: Outline, [x, z]: [number, number]) =>
	Math.abs(x - outline.centre[0]) <= outline.width / 2 &&
	Math.abs(z - outline.centre[2]) <= outline.depth / 2;

/** The drop zone under a point on the table (x, z), if any. */
const dropZoneAt = (
	point: [x: number, z: number],
	zones: Record<DropZone, Outline>,
): DropZone | null => {
	for (const zone of ["discards", "area", "hand"] as const) {
		if (contains(zones[zone], point)) return zone;
	}
	return null;
};

/** Where everything you can see sits, for one view of the game. */
const tableLayout = (
	view: PlayerView,
	selected: CardId | null,
): TableLayout => {
	const you: Seat = view.seat;
	const opponent = otherSeat(you);
	const cardPlaces = new Map<CardId, Place>();
	view.agora.forEach((id, slot) => {
		if (id !== null) cardPlaces.set(id, agoraSlot(slot));
	});
	view.discards.forEach((id, index) => {
		const [x, y, z] = discardPile.position;
		cardPlaces.set(id, {
			...discardPile,
			position: [x, y + index * 0.004, z],
			rotation: [faceUp[0], 0, ((index % 5) - 2) * 0.06],
		});
	});
	const yours = areaPlaces(view.areas[you], "you");
	const theirs = areaPlaces(view.areas[opponent], "opponent");
	for (const [id, place] of [...yours.places, ...theirs.places])
		cardPlaces.set(id, place);
	view.hand.forEach((id, index) => {
		cardPlaces.set(id, handPlace(index, view.hand.length, id === selected));
	});
	return {
		cards: cardPlaces,
		opponentHand: Array.from({ length: view.opponentHandSize }, (_, index) =>
			opponentHandPlace(index, view.opponentHandSize),
		),
		areas: { you: yours.outline, opponent: theirs.outline },
		columns: { you: yours.columns, opponent: theirs.columns },
		zones: dropZones(yours.outline),
	};
};

export {
	agoraSlot,
	deck,
	discardPile,
	dropZoneAt,
	faceDown,
	faceUp,
	labelAnchors,
	opponentHandCentre,
	tableLayout,
	tableScale,
};
export type { Column, DropZone, Outline, Place, TableLayout, Vec3 };
