import { useLayoutEffect, useRef, useState } from "react";
import { focusRing } from "../app/styles";
import { useReducedMotion } from "../app/useReducedMotion";
import { type CardId, type Language, cardTexts } from "../cards";
import { GridScene } from "./GridScene";
import { cell, columnsFor } from "./layout";
import { galleryStrings } from "./strings";

/** The size of an element in CSS pixels, kept up to date. */
const useSize = (ref: React.RefObject<HTMLElement | null>) => {
	const [size, setSize] = useState({ width: 0, height: 0 });
	useLayoutEffect(() => {
		const element = ref.current;
		if (!element) return;
		const measure = () =>
			setSize({ width: element.clientWidth, height: element.clientHeight });
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	}, [ref]);
	return size;
};

/**
 * Every Card on one scrolling grid. The Cards are drawn in 3D on a canvas
 * that stays in view while the HTML grid scrolls over it; each cell is a real
 * button labelled with the Card's name.
 */
export const GalleryGrid = ({
	order,
	language,
	onOpen,
	buttons,
}: {
	order: readonly CardId[];
	language: Language;
	onOpen: (id: CardId) => void;
	/** Filled with each Card's grid button, so focus can return to it. */
	buttons: Map<CardId, HTMLButtonElement>;
}) => {
	const scroller = useRef<HTMLDivElement>(null);
	const { width, height } = useSize(scroller);
	const columns = columnsFor(width);
	const [activeId, setActiveId] = useState<CardId | null>(null);
	const deactivate = (id: CardId) =>
		setActiveId((active) => (active === id ? null : active));
	const reducedMotion = useReducedMotion();
	const texts = cardTexts[language];

	return (
		<div ref={scroller} className="relative flex-1 min-h-0 overflow-y-auto">
			<div aria-hidden className="sticky top-0 h-0 pointer-events-none">
				<div style={{ height }}>
					{width > 0 && height > 0 && (
						<GridScene
							order={order}
							columns={columns}
							width={width}
							height={height}
							scroller={scroller}
							activeId={activeId}
							reducedMotion={reducedMotion}
						/>
					)}
				</div>
			</div>
			<ul
				aria-label={galleryStrings[language].gridLabel}
				className="relative grid"
				style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
			>
				{order.map((id) => (
					<li key={id}>
						<button
							type="button"
							ref={(button) => {
								if (button) buttons.set(id, button);
								else buttons.delete(id);
							}}
							onClick={() => onOpen(id)}
							onPointerEnter={() => setActiveId(id)}
							onPointerLeave={() => deactivate(id)}
							onFocus={() => setActiveId(id)}
							onBlur={() => deactivate(id)}
							style={{ aspectRatio: `${cell.width} / ${cell.height}` }}
							className={`w-full flex items-end justify-center pb-[2%] px-1 rounded-lg cursor-pointer ${focusRing}`}
						>
							<span className="rounded bg-black/75 px-1.5 py-0.5 text-xs sm:text-sm leading-tight text-white text-center line-clamp-2">
								{texts[id]?.name}
							</span>
						</button>
					</li>
				))}
			</ul>
		</div>
	);
};
