import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { titleFontFamily } from "../app/styles";
import type { Language } from "../cards";
import { HouseIcon, pill, serifFont, uiFont } from "../shared/look";
import { popup, primaryButton, warmGlow } from "../versus/look";
import { type StateCard, roomStrings } from "./strings";

// A Room's own screens, while no table is up: the Host's waiting page with
// the Room's link, and the centred card each blocking state shows.

/** "Link copied" stays up this long, in milliseconds. */
const copiedFor = 2000;

/** The warm ground every Room screen sits on. */
const RoomGround = ({ children }: { children: ReactNode }) => (
	<div
		className={`fixed inset-0 overflow-y-auto bg-ground text-ink-100 ${uiFont}`}
		style={warmGlow()}
	>
		{children}
	</div>
);

/** One button of a state card: the yellow main one, or a dark pill. */
type CardAction =
	| { label: string; onClick: () => void }
	| { label: string; to: string };

/**
 * A Room state as a centred card on the dimmed table: its kicker, title and
 * body, then its buttons, the main one first and focused.
 */
const RoomStateCard = ({
	language,
	card,
	primary,
	secondary,
}: {
	language: Language;
	card: StateCard;
	primary?: CardAction;
	secondary?: CardAction;
}) => {
	const titleId = useId();
	const bodyId = useId();
	const first = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
	useEffect(() => {
		first.current?.focus();
	}, []);
	const actions = [
		primary && { ...primary, look: primaryButton },
		secondary && { ...secondary, look: `${pill} h-12 px-5.5` },
	].filter((action) => action !== undefined);

	return (
		<RoomGround>
			<h1 className="sr-only">{roomStrings[language].room}</h1>
			{/* The table dims under the card. */}
			<div className="min-h-full flex items-center justify-center p-5 bg-ground/60">
				<dialog
					open
					aria-labelledby={titleId}
					aria-describedby={card.body ? bodyId : undefined}
					className={`${popup} w-120 max-w-full items-center text-center gap-3`}
				>
					<p className="m-0 text-xs uppercase tracking-[0.12em] font-medium text-opponent">
						{card.kicker}
					</p>
					<h2
						id={titleId}
						className={`${serifFont} m-0 text-[26px] leading-tight font-semibold text-ink-50`}
					>
						{card.title}
					</h2>
					{/* A live region: Connecting gets its body later. */}
					<div aria-live="polite" className="empty:-mt-3">
						{card.body && (
							<p
								id={bodyId}
								className="m-0 text-base leading-relaxed text-ink-200"
							>
								{card.body}
							</p>
						)}
					</div>
					{actions.length > 0 && (
						<div className="flex flex-wrap justify-center gap-2.5 mt-1.5">
							{actions.map((action, index) =>
								"to" in action ? (
									<Link
										key={action.label}
										ref={index === 0 ? first : undefined}
										to={action.to}
										className={action.look}
									>
										{action.label}
									</Link>
								) : (
									<button
										key={action.label}
										ref={index === 0 ? first : undefined}
										type="button"
										onClick={action.onClick}
										className={action.look}
									>
										{action.label}
									</button>
								),
							)}
						</div>
					)}
				</dialog>
			</div>
		</RoomGround>
	);
};

/** The Room's link, and a way to copy or share it. */
const useRoomLink = (link: string, title: string) => {
	const [copied, setCopied] = useState(false);
	const timer = useRef<number | undefined>(undefined);
	useEffect(() => () => window.clearTimeout(timer.current), []);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(link);
		} catch {
			return;
		}
		setCopied(true);
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => setCopied(false), copiedFor);
	};
	/** The phone's share sheet where there is one, else a copy. */
	const share = async () => {
		if (typeof navigator.share !== "function") return copy();
		try {
			await navigator.share({ title, url: link });
		} catch (error) {
			// Closing the share sheet is fine; a refused share copies instead.
			if (!(error instanceof DOMException && error.name === "AbortError"))
				await copy();
		}
	};
	return { copied, copy, share };
};

/**
 * The link as the page shows it: from the `#` on, after an ellipsis, so the
 * Room's id is what shows. Copy and Share give the whole link.
 */
const shortLink = (link: string) => {
	const hash = link.indexOf("#");
	return hash === -1 ? link : `…/${link.slice(hash)}`;
};

/**
 * The Host's page while the Room waits for its Guest: the Room's link with
 * Copy link and Share, the waiting line, a few notes and Close the Room.
 */
const RoomWaiting = ({
	language,
	link,
	onClose,
}: {
	language: Language;
	/** The Room's whole link: opening it joins the Room. */
	link: string;
	onClose: () => void;
}) => {
	const strings = roomStrings[language];
	const words = strings.waiting;
	const { copied, copy, share } = useRoomLink(link, words.title);
	const copyButton = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		copyButton.current?.focus();
	}, []);

	return (
		<RoomGround>
			<div className="min-h-full flex flex-col items-center px-5 pb-10">
				<header className="self-stretch flex items-center gap-4 py-4.5 sm:px-5">
					<span
						className="text-2xl sm:text-[30px] whitespace-nowrap text-ink-50"
						style={{ fontFamily: titleFontFamily }}
					>
						Wisdom Keeper
					</span>
					<Link to="/" className={`${pill} ml-auto shrink-0 whitespace-nowrap`}>
						<HouseIcon />
						{strings.mainMenu}
					</Link>
				</header>

				<main className="flex flex-col items-center text-center">
					<p className="mt-15 mb-0 text-[13px] uppercase tracking-[0.14em] font-medium text-opponent">
						{words.kicker}
					</p>
					<h1
						className={`${serifFont} mt-1.5 mb-0 text-[40px] leading-tight font-semibold text-ink-50`}
					>
						{words.title}
					</h1>
					<p className="mt-2.5 mb-0 text-[17px] text-ink-300">{words.lead}</p>

					<section
						aria-label={words.linkLabel}
						className="mt-8.5 w-160 max-w-full flex flex-col gap-4.5 px-7 py-6.5 text-left bg-coal-900 border border-coal-650 rounded-[18px] shadow-2xl shadow-black/60"
					>
						<div className="flex flex-wrap sm:flex-nowrap gap-2.5">
							<code className="flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap font-mono text-[15px] text-ink-100 bg-coal-950 border border-coal-675 rounded-[10px] px-4 py-3.5">
								{shortLink(link)}
							</code>
							<button
								ref={copyButton}
								type="button"
								onClick={() => void copy()}
								className={`${primaryButton} h-12.5 shrink-0`}
							>
								{copied ? words.copied : words.copy}
							</button>
							<button
								type="button"
								onClick={() => void share()}
								className={`${pill} h-12.5 shrink-0 px-4.5`}
							>
								{words.share}
							</button>
						</div>
						{/* Says "Link copied" to screen readers too. */}
						<output className="sr-only">{copied ? words.copied : ""}</output>
						<p className="m-0 flex items-center gap-3 px-4 py-3.5 rounded-xl bg-coal-850 border border-coal-650 text-[15px] text-ink-100">
							<span aria-hidden="true" className="flex gap-1.25">
								<span className="size-2 rounded-full bg-opponent" />
								<span className="size-2 rounded-full bg-opponent opacity-60" />
								<span className="size-2 rounded-full bg-opponent opacity-30" />
							</span>
							{words.status}
						</p>
						<ul className="m-0 pl-5 flex flex-col gap-1.5 text-sm leading-normal text-ink-500">
							{words.notes.map((note) => (
								<li key={note}>{note}</li>
							))}
						</ul>
					</section>

					<button
						type="button"
						onClick={onClose}
						className={`${pill} mt-5.5 h-11.5 px-5 bg-transparent text-ink-250`}
					>
						{words.close}
					</button>
				</main>
			</div>
		</RoomGround>
	);
};

export { RoomStateCard, RoomWaiting };
