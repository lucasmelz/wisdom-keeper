// PROTOTYPE, throwaway. Small shared 3D bits for the board variants. Layout stays per variant.
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import Card from "../../components/Card";
import { CARDS } from "./engine";

export type Place = {
	pos: [number, number, number];
	rot: [number, number, number];
	scale: number;
	faceUp?: boolean;
};

export const FACE_UP: [number, number, number] = [-Math.PI / 2, 0, 0];
export const FACE_DOWN: [number, number, number] = [Math.PI / 2, 0, 0];

const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpV = new THREE.Vector3();

/** Reuses v1's Card.tsx and eases it toward its target place, so moves between zones animate. */
export function TweenCard({
	id,
	place,
	highlight,
	onClick,
	onPointerDown,
	instant,
	from,
	text,
}: {
	id: string;
	/** Localised name and description (issue #15); defaults to English. */
	text?: { name: string; description: string };
	place: Place;
	/** Where the card appears from when it first mounts (e.g. the Deck). */
	from?: Place;
	highlight?: boolean;
	onClick?: (e: ThreeEvent<MouseEvent>) => void;
	onPointerDown?: (e: ThreeEvent<PointerEvent>) => void;
	instant?: boolean;
}) {
	const ref = useRef<THREE.Group>(null);
	const init = useRef(false);
	useFrame((_, dt) => {
		const g = ref.current;
		if (!g) return;
		tmpV.set(...place.pos);
		tmpQ.setFromEuler(tmpE.set(...place.rot));
		if (!init.current && from && !instant) {
			g.position.set(...from.pos);
			g.quaternion.setFromEuler(tmpE.set(...from.rot));
			g.scale.setScalar(from.scale);
			init.current = true;
			return;
		}
		if (!init.current || instant) {
			g.position.copy(tmpV);
			g.quaternion.copy(tmpQ);
			g.scale.setScalar(place.scale);
			init.current = true;
			return;
		}
		const k = 1 - 0.0005 ** dt;
		g.position.lerp(tmpV, k);
		g.quaternion.slerp(tmpQ, k);
		g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, place.scale, k));
	});
	const c = CARDS[id];
	return (
		<group
			ref={ref}
			onClick={
				onClick
					? (e) => {
							e.stopPropagation();
							onClick(e);
						}
					: undefined
			}
			onPointerDown={onPointerDown}
		>
			<Card
				title={text?.name ?? c.name}
				description={text?.description ?? c.description}
				imagePath={c.image}
				backgroundImage={c.backgroundImage}
				fontColor={c.fontColor}
				scale={1}
				isHoveringSlot={highlight}
			/>
		</group>
	);
}

/** A face-down stack for the Deck, with thickness proportional to the cards left. */
export function DeckStack({
	count,
	place,
	topId,
	onClick,
	highlight,
}: {
	count: number;
	place: Place;
	topId?: string;
	onClick?: () => void;
	highlight?: boolean;
}) {
	if (!count || !topId) return null;
	const h = 0.008 * count;
	return (
		<group>
			<mesh position={[place.pos[0], place.pos[1] + h / 2, place.pos[2]]}>
				<boxGeometry args={[5 * place.scale, h, 7.5 * place.scale]} />
				<meshStandardMaterial color="#1a1a1a" />
			</mesh>
			<TweenCard
				id={topId}
				instant
				place={{
					...place,
					pos: [place.pos[0], place.pos[1] + h, place.pos[2]],
				}}
				onClick={onClick}
				highlight={highlight}
			/>
		</group>
	);
}
