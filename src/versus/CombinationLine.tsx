import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { CardId } from "../cards";
import type { ScoredCombination } from "../engine";
import { themeColor } from "../shared/themeColor";
import type { Vec3 } from "./layout";

// What follows a Combination's Cards across the Versus table: named points
// that move with each Card, and the gold line drawn between the two Cards of
// a Combination just formed.

/**
 * Points that move with the Cards, by name (see `cornerOf` and `markOf`).
 * Labels and lines follow them as Cards fly.
 */
type Anchors = React.RefObject<Map<string, THREE.Object3D>>;

/** A Card's top right corner: where its "+n" badge sits. */
const cornerOf = (id: CardId) => `${id}:corner`;
/** Beside a Card's title: an end of a Combination's gold line. */
const markOf = (id: CardId) => `${id}:mark`;

/** The size of every Card before its scale. */
const cardWidth = 5;
const cardHeight = 7.5;
/** In a Card's own units: its top right corner, and left of its title. */
const cornerAnchor: Vec3 = [cardWidth / 2, cardHeight / 2, 0.15];
const markAnchor: Vec3 = [-cardWidth / 2 - 0.75, 3.1, 0.15];

/** The Card a Combination's Philosopher scored with: their School or Idea. */
const partnerOf = ({ combination }: ScoredCombination): CardId =>
	combination.kind === "school" ? combination.school : combination.idea;

/**
 * What one play scored: the points of every Combination it formed, added up,
 * and the Cards its "+n" sits beside. A Card that forms several Combinations
 * at once (a Philosopher with their School and an Idea, say) is the one
 * Card in all of them: the "+n" sits beside it. A lone Combination's sits
 * between its two Cards.
 */
const playScore = (
	combinations: readonly ScoredCombination[],
): { points: number; beside: CardId[] } => {
	const pairs = combinations.map((scored) => [
		scored.combination.philosopher,
		partnerOf(scored),
	]);
	const [first = []] = pairs;
	const played = first.filter((id) => pairs.every((pair) => pair.includes(id)));
	return {
		points: combinations.reduce((sum, { points }) => sum + points, 0),
		beside: pairs.length > 1 && played.length === 1 ? played : first,
	};
};

/** A raycast that hits nothing: the line is light, not a target. */
const ignoreRays = () => {};

/**
 * The gold line between the two Cards of a Combination just formed, with a
 * dot at each end, drawn from beside one Card's title to the other's. It
 * follows the Cards while they fly to their places.
 */
const CombinationLine = ({
	from,
	to,
	anchors,
}: {
	/** The anchors at its two ends. */
	from: string;
	to: string;
	anchors: Anchors;
}) => {
	const group = useRef<THREE.Group>(null);
	const line = useRef<THREE.Group>(null);
	const start = useRef<THREE.Mesh>(null);
	const end = useRef<THREE.Mesh>(null);
	const points = useMemo(
		() => ({
			a: new THREE.Vector3(),
			b: new THREE.Vector3(),
			along: new THREE.Vector3(),
			up: new THREE.Vector3(0, 1, 0),
		}),
		[],
	);
	useFrame(() => {
		const a = anchors.current.get(from);
		const b = anchors.current.get(to);
		const node = group.current;
		if (!node || !line.current || !start.current || !end.current) return;
		node.visible = a !== undefined && b !== undefined;
		if (!a || !b) return;
		a.getWorldPosition(points.a);
		b.getWorldPosition(points.b);
		points.along.subVectors(points.b, points.a);
		const length = points.along.length();
		line.current.position.addVectors(points.a, points.b).multiplyScalar(0.5);
		if (length > 0)
			line.current.quaternion.setFromUnitVectors(
				points.up,
				points.along.divideScalar(length),
			);
		line.current.scale.set(1, Math.max(length, 1e-3), 1);
		start.current.position.copy(points.a);
		end.current.position.copy(points.b);
	});
	const gold = themeColor("accent");
	return (
		<group ref={group} visible={false}>
			<group ref={line}>
				<mesh raycast={ignoreRays}>
					<cylinderGeometry args={[0.035, 0.035, 1, 8]} />
					<meshBasicMaterial color={gold} toneMapped={false} />
				</mesh>
				<mesh raycast={ignoreRays}>
					<cylinderGeometry args={[0.11, 0.11, 1, 12]} />
					<meshBasicMaterial
						color={gold}
						transparent
						opacity={0.3}
						depthWrite={false}
						toneMapped={false}
					/>
				</mesh>
			</group>
			{[start, end].map((dot, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: always two ends
				<mesh key={index} ref={dot} raycast={ignoreRays}>
					<sphereGeometry args={[0.085, 16, 12]} />
					<meshBasicMaterial color={gold} toneMapped={false} />
				</mesh>
			))}
		</group>
	);
};

export {
	CombinationLine,
	cornerAnchor,
	cornerOf,
	markAnchor,
	markOf,
	partnerOf,
	playScore,
};
export type { Anchors };
