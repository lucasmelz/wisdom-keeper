import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { focusRing } from "../app/styles";
import { useReducedMotion } from "../app/useReducedMotion";
import type { CardId, Language } from "../cards";
import { InspectorScene, type Pose } from "./InspectorScene";
import { galleryStrings } from "./strings";

/** How long a reduced-motion flip (a tap) fades out, and then in again. */
const fadeMs = 150;
/** One arrow-key turn of the Card. */
const keyTurn = Math.PI / 8;
const maxTilt = 0.7;

const clampTilt = (x: number) => Math.max(-maxTilt, Math.min(maxTilt, x));
/** The nearest face to a turn: whole half-turns, so 0 is the front. */
const halfTurns = (y: number) => Math.round(y / Math.PI);
const showsBack = (y: number) => Math.abs(halfTurns(y)) % 2 === 1;

/**
 * The inspected Card in 3D. A tap flips it, a drag turns it and settles on
 * the nearer side, and the arrow keys turn it while it has focus. Its text
 * alternative names the side it shows. Each new Card starts face up.
 */
export const CardView = ({
	cardId,
	name,
	language,
	lean,
	className = "",
}: {
	cardId: CardId;
	name: string;
	language: Language;
	/** How far the Card leans to one side at rest, in radians. */
	lean?: number;
	className?: string;
}) => {
	const reducedMotion = useReducedMotion();
	const pose = useRef<Pose>({ x: 0, y: 0 });
	const [face, setFace] = useState({ cardId, back: false });
	const back = face.cardId === cardId && face.back;
	const [fading, setFading] = useState(false);
	const fadeTimer = useRef<number | undefined>(undefined);

	// biome-ignore lint/correctness/useExhaustiveDependencies: a new Card starts face up
	useLayoutEffect(() => {
		pose.current = { x: 0, y: 0 };
		window.clearTimeout(fadeTimer.current);
		setFading(false);
	}, [cardId]);
	useEffect(() => () => window.clearTimeout(fadeTimer.current), []);

	const settle = () => setFace({ cardId, back: showsBack(pose.current.y) });

	const flip = () => {
		setFace({ cardId, back: !back });
		const turnOver = () => {
			pose.current = { x: 0, y: (halfTurns(pose.current.y) + 1) * Math.PI };
		};
		if (!reducedMotion) {
			turnOver();
			return;
		}
		// Reduced motion: fade out, turn over unseen, fade back in.
		setFading(true);
		window.clearTimeout(fadeTimer.current);
		fadeTimer.current = window.setTimeout(() => {
			turnOver();
			setFading(false);
		}, fadeMs);
	};

	const rotate = (key: string) => {
		const { x, y } = pose.current;
		const turns: Record<string, Pose> = {
			ArrowLeft: { x, y: y - keyTurn },
			ArrowRight: { x, y: y + keyTurn },
			ArrowUp: { x: clampTilt(x - keyTurn), y },
			ArrowDown: { x: clampTilt(x + keyTurn), y },
		};
		const turned = turns[key];
		if (!turned) return false;
		pose.current = turned;
		settle();
		return true;
	};

	// Drag to rotate; on release the Card settles on its nearest face. A tap
	// without dragging flips it.
	const drag = useRef<{
		x: number;
		y: number;
		from: Pose;
		moved: boolean;
	} | null>(null);
	const release = () => {
		const ended = drag.current;
		drag.current = null;
		if (!ended) return;
		if (!ended.moved) {
			flip();
			return;
		}
		pose.current = { x: 0, y: halfTurns(pose.current.y) * Math.PI };
		settle();
	};

	return (
		<div
			role="img"
			aria-label={galleryStrings[language].cardView(name, back)}
			// biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys turn the Card while it has focus
			tabIndex={0}
			onKeyDown={(event) => {
				if (event.altKey || event.ctrlKey || event.metaKey) return;
				// A handled key doesn't also step to another Card.
				if (rotate(event.key)) event.preventDefault();
			}}
			onPointerDown={(event) => {
				event.currentTarget.setPointerCapture?.(event.pointerId);
				drag.current = {
					x: event.clientX,
					y: event.clientY,
					from: pose.current,
					moved: false,
				};
			}}
			onPointerMove={(event) => {
				const current = drag.current;
				if (!current) return;
				const dx = event.clientX - current.x;
				const dy = event.clientY - current.y;
				if (Math.abs(dx) + Math.abs(dy) > 6) current.moved = true;
				pose.current = {
					x: clampTilt(current.from.x + dy * 0.008),
					y: current.from.y + dx * 0.012,
				};
			}}
			onPointerUp={release}
			onPointerCancel={() => {
				// The browser took the touch over to scroll: settle, don't flip.
				drag.current = null;
				pose.current = { x: 0, y: halfTurns(pose.current.y) * Math.PI };
				settle();
			}}
			// Sideways drags turn the Card; up and down still scroll the page.
			style={{ touchAction: "pan-y" }}
			className={`relative cursor-grab active:cursor-grabbing rounded-lg transition-opacity duration-150 ${fading ? "opacity-0" : "opacity-100"} ${focusRing} ${className}`}
		>
			<InspectorScene
				id={cardId}
				pose={pose}
				reducedMotion={reducedMotion}
				lean={lean}
			/>
		</div>
	);
};
