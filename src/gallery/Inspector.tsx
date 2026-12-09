import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { focusRing } from "../app/styles";
import { useReducedMotion } from "../app/useReducedMotion";
import type { CardId, Language } from "../cards";
import { InspectorScene, type Pose } from "./InspectorScene";
import { StudySidebar } from "./StudySidebar";
import { galleryStrings } from "./strings";
import { studyEntry } from "./study";

/** How long a reduced-motion flip fades out, and then in again. */
const fadeMs = 150;
/** One arrow-key turn of the Card. */
const keyTurn = Math.PI / 8;
const maxTilt = 0.7;

const clampTilt = (x: number) => Math.max(-maxTilt, Math.min(maxTilt, x));
/** The nearest face to a turn: whole half-turns, so 0 is the front. */
const halfTurns = (y: number) => Math.round(y / Math.PI);
const showsBack = (y: number) => Math.abs(halfTurns(y)) % 2 === 1;

/** True for a control that Space presses, so Space doesn't flip the Card. */
const isControl = (target: EventTarget | null) =>
	target instanceof Element &&
	target.closest("button, a, input, select, textarea") !== null;

const controlButton = `rounded-full bg-white/15 hover:bg-white/25 px-4 py-1.5 text-sm cursor-pointer ${focusRing}`;

/**
 * The full Card on its own, to drag round and flip, beside its study
 * sidebar. Prev and Next step through `order`; Escape closes.
 */
export const Inspector = ({
	cardId,
	order,
	language,
	onClose,
	onShow,
}: {
	cardId: CardId;
	order: readonly CardId[];
	language: Language;
	onClose: () => void;
	/** Shows another Card in the inspector. */
	onShow: (id: CardId) => void;
}) => {
	const strings = galleryStrings[language];
	const entry = studyEntry(cardId, language);
	const reducedMotion = useReducedMotion();
	const dialog = useRef<HTMLDialogElement>(null);
	const cardView = useRef<HTMLDivElement>(null);

	// The pose the 3D Card turns to; which face is up is kept per Card, so
	// each new Card starts face up.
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

	// Focus moves into the inspector, and back into it when the control that
	// had focus goes away (such as a followed Combination link).
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs for each new Card
	useEffect(() => {
		const element = dialog.current;
		if (element && !element.contains(document.activeElement)) element.focus();
	}, [cardId]);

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

	const index = order.indexOf(cardId);
	const step = (by: number) =>
		onShow(order[(index + by + order.length) % order.length] ?? cardId);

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

	// Inspector keys work wherever focus is while the inspector is open.
	const onKey = useRef<(event: KeyboardEvent) => void>(() => {});
	onKey.current = (event) => {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const onCardView = event.target === cardView.current;
		if (onCardView && rotate(event.key)) {
			event.preventDefault();
			return;
		}
		switch (event.key) {
			case "Escape":
				event.preventDefault();
				onClose();
				break;
			case "f":
			case "F":
				flip();
				break;
			case " ":
				if (isControl(event.target)) return;
				event.preventDefault();
				flip();
				break;
			case "ArrowLeft":
				step(-1);
				break;
			case "ArrowRight":
				step(1);
				break;
		}
	};
	useEffect(() => {
		const listener = (event: KeyboardEvent) => onKey.current(event);
		window.addEventListener("keydown", listener);
		return () => window.removeEventListener("keydown", listener);
	}, []);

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
		// The grid behind is inert while this is open, so it acts as a modal.
		<dialog
			open
			ref={dialog}
			aria-modal="true"
			aria-label={entry.name}
			tabIndex={-1}
			className="fixed inset-0 z-50 m-0 p-0 border-0 w-full h-full max-w-none max-h-none flex flex-col md:flex-row overflow-y-auto md:overflow-hidden bg-stone-950 text-stone-100 outline-none"
		>
			<div className="relative shrink-0 h-[60dvh] md:h-full md:flex-1 min-w-0">
				<div
					ref={cardView}
					role="img"
					aria-label={strings.cardView(entry.name)}
					// biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys turn the Card while it has focus
					tabIndex={0}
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
					onPointerCancel={release}
					style={{ touchAction: "none" }}
					className={`absolute inset-0 cursor-grab active:cursor-grabbing transition-opacity duration-150 ${fading ? "opacity-0" : "opacity-100"} ${focusRing} focus-visible:outline-offset-[-6px]`}
				>
					<InspectorScene
						id={cardId}
						pose={pose}
						reducedMotion={reducedMotion}
					/>
				</div>
				<div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
					<button
						type="button"
						onClick={onClose}
						className={`${controlButton} pointer-events-auto`}
					>
						<span aria-hidden>✕</span> {strings.close}
					</button>
					<p className="text-xs text-stone-300 text-right">
						{strings.inspectorHint}
					</p>
				</div>
				<div className="absolute bottom-3 inset-x-0 flex justify-center gap-2 pointer-events-none">
					<button
						type="button"
						onClick={() => step(-1)}
						className={`${controlButton} pointer-events-auto`}
					>
						<span aria-hidden>‹</span> {strings.previous}
					</button>
					<button
						type="button"
						aria-pressed={back}
						onClick={flip}
						className={`rounded-full bg-amber-300 hover:bg-amber-200 text-stone-900 px-4 py-1.5 text-sm font-semibold cursor-pointer pointer-events-auto ${focusRing}`}
					>
						{strings.flip}
					</button>
					<button
						type="button"
						onClick={() => step(1)}
						className={`${controlButton} pointer-events-auto`}
					>
						{strings.next} <span aria-hidden>›</span>
					</button>
				</div>
			</div>
			<StudySidebar
				entry={entry}
				language={language}
				className="p-4 pb-8 border-t md:border-t-0 md:border-l border-white/10 md:w-[380px] md:shrink-0 md:overflow-y-auto"
			/>
		</dialog>
	);
};
