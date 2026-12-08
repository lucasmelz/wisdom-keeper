import { Vector3 } from "three";
import type { Connection, Language } from "../types/types";
import { connections } from "./historic/connections";
import { namesOf } from "./historic/names";

/** The Historic mode board lines between related Cards, keyed by Card name. */
const getConnections = (language: Language): Connection[] =>
	connections.map(({ cards, points }) => ({
		cards: namesOf(cards, language),
		points: points.map(([x, y, z]) => new Vector3(x, y, z)),
		isActive: false,
	}));

export { getConnections };
