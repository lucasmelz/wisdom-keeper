import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Link, useHref, useLocation } from "react-router";
import { focusRing } from "../app/styles";
import { useMediaQuery } from "../app/useMediaQuery";
import { useReducedMotion } from "../app/useReducedMotion";
import { type CardId, type Language, cardTexts } from "../cards";
import { CardInfo, CombinationList } from "./CardStudy";
import { CardThumbnail } from "./CardThumbnail";
import { CardView } from "./CardView";
import { schoolOf } from "./browse";
import {
	CloseIcon,
	LinkIcon,
	NextIcon,
	PreviousIcon,
	ShareIcon,
	pill,
	roundButton,
	uiFont,
} from "./look";
import { schoolColour } from "./schoolColours";
import { galleryStrings } from "./strings";
import { studyEntry } from "./study";

/** "Link copied" stays up this long. */
const copiedMs = 2000;
/** The inspector's ground, under the Card's glow. */
const ground = "#0b0b0b";

/**
 * A soft wash of the inspected Card's colour behind it, fading to the ground,
 * as if the Card lit the room. `shape` sizes it and centres it on the Card.
 */
const glow = (shape: string) =>
	`radial-gradient(${shape}, color-mix(in srgb, var(--card-glow) 27%, transparent), transparent), ${ground}`;
/** Desktops: round the middle column's Card. */
const wideGlow = glow("ellipse 42% 62% at 50% 46%");
/**
 * Phones: round the Card below the top bar. Sized in pixels from the top,
 * so the sticky top bar paints the same glow as the page behind it.
 */
const narrowGlow = glow("ellipse 420px 330px at 50% 230px");

/** The Card's link, and a way to copy or share it. */
const useCardLink = (cardId: CardId, name: string) => {
	const href = useHref(`/gallery/${cardId}`);
	const [copied, setCopied] = useState(false);
	const timer = useRef<number | undefined>(undefined);
	useEffect(() => () => window.clearTimeout(timer.current), []);

	const url = () => new URL(href, window.location.href).href;
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(url());
		} catch {
			return;
		}
		setCopied(true);
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => setCopied(false), copiedMs);
	};
	/** The phone's share sheet where there is one, else a copy. */
	const share = async () => {
		if (typeof navigator.share !== "function") return copy();
		try {
			await navigator.share({ title: name, url: url() });
		} catch (error) {
			// Closing the share sheet is fine; a refused share copies instead.
			if (!(error instanceof DOMException && error.name === "AbortError")) {
				await copy();
			}
		}
	};
	return { copied, copy, share };
};

/**
 * Every Card the filters show, as small thumbnails to jump between, with a
 * line between Schools. The inspected Card is larger and outlined.
 */
const Filmstrip = ({
	cardId,
	order,
	language,
}: {
	cardId: CardId;
	order: readonly CardId[];
	language: Language;
}) => {
	// Keep the inspector's history state, so Back still closes it.
	const { state } = useLocation();
	const current = useRef<HTMLAnchorElement>(null);
	const reducedMotion = useReducedMotion();
	// biome-ignore lint/correctness/useExhaustiveDependencies: follows the inspected Card
	useEffect(() => {
		current.current?.scrollIntoView?.({
			block: "nearest",
			inline: "center",
			behavior: reducedMotion ? "auto" : "smooth",
		});
	}, [cardId]);

	return (
		<ol className="flex-1 min-w-0 flex items-end gap-2.5 overflow-x-auto px-2 py-1 [scrollbar-width:thin] *:first:ml-auto *:last:mr-auto">
			{order.map((id, index) => {
				const isCurrent = id === cardId;
				const newSchool =
					index > 0 && schoolOf(id) !== schoolOf(order[index - 1] ?? id);
				return (
					<li key={id} className="flex items-end gap-2.5 shrink-0">
						{newSchool && (
							<span aria-hidden className="w-px h-14 mx-1 mb-2 bg-[#333]" />
						)}
						<Link
							ref={isCurrent ? current : undefined}
							to={`/gallery/${id}`}
							replace
							state={state}
							aria-label={cardTexts[language][id]?.name}
							aria-current={isCurrent ? "true" : undefined}
							className={`block rounded-[3px] ${focusRing} ${
								isCurrent
									? "w-14 ring-[3px] ring-[#f2cf4a]"
									: "w-12 opacity-70 hover:opacity-100"
							}`}
						>
							<CardThumbnail id={id} />
						</Link>
					</li>
				);
			})}
		</ol>
	);
};

/**
 * The full Card on its own, to drag round or tap to flip, with what to know
 * about it and its Combinations. Previous and Next step through `order`,
 * the Cards the filters show; Escape closes. Desktops get three columns and
 * a strip of every shown Card; phones get the Card on top and a sheet below.
 */
export const Inspector = ({
	cardId,
	order,
	filterName,
	language,
	onClose,
	onShow,
}: {
	cardId: CardId;
	order: readonly CardId[];
	/** Names what the filters show, such as "Philosophers". */
	filterName: string;
	language: Language;
	onClose: () => void;
	/** Shows another Card in the inspector. */
	onShow: (id: CardId) => void;
}) => {
	const strings = galleryStrings[language];
	const entry = studyEntry(cardId, language);
	const wide = useMediaQuery("(min-width: 1024px)");
	const dialog = useRef<HTMLDialogElement>(null);
	const link = useCardLink(cardId, entry.name);
	const reducedMotion = useReducedMotion();

	// Focus moves into the inspector, and back into it when the control that
	// had focus goes away (such as a followed Combination link).
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs for each new Card
	useEffect(() => {
		const element = dialog.current;
		if (element && !element.contains(document.activeElement)) element.focus();
	}, [cardId]);

	const index = Math.max(0, order.indexOf(cardId));
	const neighbour = (by: number) =>
		order[(index + by + order.length) % order.length] ?? cardId;
	const nameOf = (id: CardId) => cardTexts[language][id]?.name ?? "";
	const previous = neighbour(-1);
	const next = neighbour(1);
	const place = strings.placeOf(index + 1, order.length);

	// Inspector keys work wherever focus is while the inspector is open.
	const onKey = useRef<(event: KeyboardEvent) => void>(() => {});
	onKey.current = (event) => {
		if (event.defaultPrevented) return;
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		switch (event.key) {
			case "Escape":
				event.preventDefault();
				onClose();
				break;
			case "ArrowLeft":
				onShow(previous);
				break;
			case "ArrowRight":
				onShow(next);
				break;
		}
	};
	useEffect(() => {
		const listener = (event: KeyboardEvent) => onKey.current(event);
		window.addEventListener("keydown", listener);
		return () => window.removeEventListener("keydown", listener);
	}, []);

	const copied = (
		<output className="sr-only">{link.copied ? strings.linkCopied : ""}</output>
	);

	return (
		// The grid behind is inert while this is open, so it acts as a modal.
		<dialog
			open
			ref={dialog}
			aria-modal="true"
			aria-label={entry.name}
			tabIndex={-1}
			style={
				{
					"--card-glow": schoolColour(schoolOf(cardId)),
					background: wide ? wideGlow : narrowGlow,
					transition: reducedMotion ? undefined : "--card-glow 600ms ease",
				} as CSSProperties
			}
			className={`fixed inset-0 z-50 m-0 p-0 border-0 w-full h-full max-w-none max-h-none text-[#ece8e1] outline-none ${uiFont} ${
				wide ? "flex flex-col overflow-hidden" : "overflow-y-auto"
			}`}
		>
			{wide ? (
				<>
					<div className="flex items-center gap-3.5 px-8 py-5">
						<button type="button" onClick={onClose} className={pill}>
							<CloseIcon />
							{strings.close}
						</button>
						<p className="ml-auto text-[13px] text-[#8d877d]">
							{strings.inspectorHint}
						</p>
						<button
							type="button"
							onClick={() => void link.copy()}
							className={`${pill} text-sm`}
						>
							<LinkIcon />
							{link.copied ? strings.linkCopied : strings.copyLink}
						</button>
						{copied}
					</div>
					<div className="flex-1 min-h-0 flex items-center px-12">
						<CardInfo
							entry={entry}
							language={language}
							className="w-[340px] xl:w-[380px] shrink-0 max-h-full overflow-y-auto py-2"
						/>
						<CardView
							cardId={cardId}
							name={entry.name}
							language={language}
							lean={0.12}
							className="flex-1 self-stretch min-w-0"
						/>
						<CombinationList
							entry={entry}
							language={language}
							className="w-[320px] xl:w-[360px] shrink-0"
						/>
					</div>
					<nav
						aria-label={strings.browse(filterName)}
						className="flex items-center gap-3.5 px-8 pt-4 pb-5 border-t border-[#1f1f1f] bg-[#0e0e0e]"
					>
						<button
							type="button"
							aria-label={strings.stepTo(strings.previous, nameOf(previous))}
							onClick={() => onShow(previous)}
							className={roundButton}
						>
							<PreviousIcon />
						</button>
						<p
							aria-live="polite"
							className="w-[120px] shrink-0 text-[13px] text-[#a8a296]"
						>
							{filterName}
							<span className="sr-only"> · </span>
							<span className="block text-[#ece8e1]">{place}</span>
						</p>
						<Filmstrip cardId={cardId} order={order} language={language} />
						<button
							type="button"
							aria-label={strings.stepTo(strings.next, nameOf(next))}
							onClick={() => onShow(next)}
							className={`group flex items-center gap-3.5 text-right rounded-full cursor-pointer ${focusRing}`}
						>
							<span className="w-[120px] text-[13px] text-[#a8a296]">
								{strings.next}
								<span className="block truncate text-[#ece8e1]">
									{nameOf(next)}
								</span>
							</span>
							<span
								className={`${roundButton} group-hover:bg-[#262626] focus-visible:outline-none`}
							>
								<NextIcon />
							</span>
						</button>
					</nav>
				</>
			) : (
				<>
					<div
						style={{ background: narrowGlow }}
						className="sticky top-0 z-20 flex items-center gap-2.5 px-4 pt-4 pb-2"
					>
						<button
							type="button"
							aria-label={strings.close}
							onClick={onClose}
							className={roundButton}
						>
							<CloseIcon />
						</button>
						<p
							aria-live="polite"
							className="flex-1 text-center text-[13px] text-[#a8a296]"
						>
							{filterName} · <span className="text-[#ece8e1]">{place}</span>
						</p>
						<button
							type="button"
							aria-label={strings.share}
							onClick={() => void link.share()}
							className={roundButton}
						>
							<ShareIcon />
						</button>
						{copied}
					</div>
					<div className="sticky top-[68px] flex flex-col items-center">
						<CardView
							cardId={cardId}
							name={entry.name}
							language={language}
							lean={-0.14}
							className="w-full h-[clamp(240px,calc(100dvh-400px),400px)]"
						/>
						{/* Two equal columns, as wide as the longer label needs. */}
						<div className="grid grid-flow-col auto-cols-fr gap-3 pt-3">
							<button
								type="button"
								aria-label={strings.stepTo(strings.previous, nameOf(previous))}
								onClick={() => onShow(previous)}
								className={`${pill} text-sm min-h-12`}
							>
								<PreviousIcon />
								{strings.previous}
							</button>
							<button
								type="button"
								aria-label={strings.stepTo(strings.next, nameOf(next))}
								onClick={() => onShow(next)}
								className={`${pill} text-sm min-h-12`}
							>
								{strings.next}
								<NextIcon />
							</button>
						</div>
						<p className="pt-2 text-xs text-[#8d877d]">
							{strings.inspectorHint}
						</p>
					</div>
					<div className="relative z-10 mt-4 min-h-[60dvh] flex flex-col gap-3 rounded-t-[20px] bg-[#151515] px-[18px] pt-2.5 pb-10">
						<span
							aria-hidden
							className="self-center w-10 h-[5px] rounded-full bg-[#3a3a3a]"
						/>
						<CardInfo entry={entry} language={language} compact />
						<CombinationList entry={entry} language={language} compact />
					</div>
				</>
			)}
		</dialog>
	);
};
