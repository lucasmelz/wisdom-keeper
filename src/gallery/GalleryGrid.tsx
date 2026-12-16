import { useId, useLayoutEffect, useRef, useState } from "react";
import { focusRing } from "../app/styles";
import { useReducedMotion } from "../app/useReducedMotion";
import { type CardId, type Language, cardTexts } from "../cards";
import { serifFont } from "../shared/look";
import { GridScene, type Slot } from "./GridScene";
import { type Chapter, cardMeta } from "./browse";
import { schoolColour } from "./schoolColours";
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
 * Where each Card's slot sits in the content, measured again whenever the
 * content changes size or shows other Cards.
 */
const useSlots = (
	content: React.RefObject<HTMLElement | null>,
	slotElements: Map<CardId, HTMLElement>,
	/** The shown Cards' ids, so a new set of Cards is measured again. */
	shownKey: string,
) => {
	const [slots, setSlots] = useState<ReadonlyMap<CardId, Slot>>(new Map());
	// biome-ignore lint/correctness/useExhaustiveDependencies: measures again when other Cards are shown
	useLayoutEffect(() => {
		const element = content.current;
		if (!element) return;
		const measure = () => {
			const origin = element.getBoundingClientRect();
			const measured = new Map<CardId, Slot>();
			for (const [id, slot] of slotElements) {
				const rect = slot.getBoundingClientRect();
				if (rect.width === 0) continue;
				measured.set(id, {
					left: rect.left - origin.left,
					top: rect.top - origin.top,
					width: rect.width,
				});
			}
			setSlots(measured);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	}, [content, slotElements, shownKey]);
	return slots;
};

const ChapterView = ({
	chapter,
	language,
	onOpen,
	slotElements,
	buttons,
	onActive,
	onInactive,
}: {
	chapter: Chapter;
	language: Language;
	onOpen: (id: CardId) => void;
	slotElements: Map<CardId, HTMLElement>;
	buttons: Map<CardId, HTMLButtonElement>;
	onActive: (id: CardId) => void;
	onInactive: (id: CardId) => void;
}) => {
	const strings = galleryStrings[language];
	const texts = cardTexts[language];
	const headingId = useId();
	const colour = schoolColour(chapter.school);

	return (
		<section
			aria-labelledby={headingId}
			className="flex flex-col lg:flex-row gap-3 lg:gap-9 py-4 lg:pt-7 lg:pb-5 border-b border-coal-850"
		>
			<div className="lg:w-[210px] lg:shrink-0 lg:sticky lg:top-4 lg:self-start">
				<div className="flex items-center gap-2 lg:block">
					<span
						aria-hidden
						className="block w-6 h-[3px] lg:w-10 lg:h-1 lg:mb-3.5 rounded-sm"
						style={{ background: colour }}
					/>
					<p
						aria-hidden
						className={`hidden lg:block text-[15px] tracking-wider text-ink-600 ${serifFont}`}
					>
						{chapter.numeral}
					</p>
					<h2
						id={headingId}
						className={`text-[19px] lg:text-[26px] lg:mt-1 lg:mb-1.5 leading-tight font-semibold text-ink-50 ${serifFont}`}
					>
						{texts[chapter.school]?.name}
					</h2>
					<span className="ml-auto text-xs text-ink-600 lg:hidden">
						{strings.cardCount(chapter.cards.length)}
					</span>
				</div>
				<p className="hidden lg:block mb-3.5 text-sm leading-normal text-ink-400 line-clamp-4">
					{texts[chapter.school]?.description}
				</p>
				<p className="hidden lg:flex flex-col gap-1 text-[13px] text-ink-600">
					<span>{strings.philosopherCount(chapter.philosophers)}</span>
					<span>{strings.ideaCount(chapter.ideas)}</span>
				</p>
			</div>
			<ul className="flex-1 min-w-0 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-4 lg:gap-x-5 lg:gap-y-6">
				{chapter.cards.map((id) => (
					<li key={id}>
						<button
							type="button"
							ref={(button) => {
								if (button) buttons.set(id, button);
								else buttons.delete(id);
							}}
							aria-labelledby={`${headingId}-${id}`}
							aria-describedby={`${headingId}-${id}-meta`}
							onClick={() => onOpen(id)}
							onPointerEnter={() => onActive(id)}
							onPointerLeave={() => onInactive(id)}
							onFocus={() => onActive(id)}
							onBlur={() => onInactive(id)}
							className={`group w-full flex flex-col gap-1.5 lg:gap-2.5 text-left rounded cursor-pointer ${focusRing}`}
						>
							{/* The 3D Card is drawn over this slot. */}
							<span
								ref={(slot) => {
									if (slot) slotElements.set(id, slot);
									else slotElements.delete(id);
								}}
								className="block w-full aspect-[2/3]"
							/>
							{/* The shadow keeps the text readable over a Card's glow. */}
							<span className="flex flex-col gap-0.5 [text-shadow:0_0_3px_black,0_1px_6px_black]">
								<span
									id={`${headingId}-${id}`}
									className="text-[13px] lg:text-[15px] font-medium leading-tight text-ink-50 group-hover:text-white"
								>
									{texts[id]?.name}
								</span>
								<span
									id={`${headingId}-${id}-meta`}
									className="hidden sm:block text-xs text-ink-600 group-hover:text-ink-100 group-focus:text-ink-100"
								>
									{cardMeta(id, language)}
								</span>
							</span>
						</button>
					</li>
				))}
			</ul>
		</section>
	);
};

/**
 * The shown Cards in School chapters. The Cards are drawn in 3D on a canvas
 * that stays in view while the HTML scrolls over it; each Card is a real
 * button with its name and a short line about it.
 */
export const GalleryGrid = ({
	chapters,
	language,
	onOpen,
	buttons,
	covered,
}: {
	chapters: readonly Chapter[];
	language: Language;
	onOpen: (id: CardId) => void;
	/** Filled with each Card's grid button, so focus can return to it. */
	buttons: Map<CardId, HTMLButtonElement>;
	/** True while the inspector covers the grid, which stops drawing. */
	covered: boolean;
}) => {
	const scroller = useRef<HTMLElement>(null);
	const content = useRef<HTMLDivElement>(null);
	const { width, height } = useSize(scroller);
	const slotElements = useRef(new Map<CardId, HTMLElement>()).current;
	const shownKey = chapters.flatMap((chapter) => chapter.cards).join(" ");
	const slots = useSlots(content, slotElements, shownKey);
	const [activeId, setActiveId] = useState<CardId | null>(null);
	const onInactive = (id: CardId) =>
		setActiveId((active) => (active === id ? null : active));
	const reducedMotion = useReducedMotion();

	return (
		<main
			ref={scroller}
			aria-label={galleryStrings[language].gridLabel}
			className="relative flex-1 min-h-0 overflow-y-auto"
		>
			<div aria-hidden className="sticky top-0 h-0 pointer-events-none">
				<div style={{ height }}>
					{width > 0 && height > 0 && (
						<GridScene
							slots={slots}
							width={width}
							height={height}
							scroller={scroller}
							activeId={activeId}
							reducedMotion={reducedMotion}
							paused={covered}
						/>
					)}
				</div>
			</div>
			<div ref={content} className="relative px-4 lg:px-10 pt-1 pb-16">
				{chapters.map((chapter) => (
					<ChapterView
						key={chapter.school}
						chapter={chapter}
						language={language}
						onOpen={onOpen}
						slotElements={slotElements}
						buttons={buttons}
						onActive={setActiveId}
						onInactive={onInactive}
					/>
				))}
			</div>
		</main>
	);
};
