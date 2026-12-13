import { useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import { leavingGame } from "../app/LeaveGameGuard";
import { focusRing } from "../app/styles";
import type { Language } from "../cards";
import {
	type GameResult,
	type Seat,
	type SideResult,
	otherSeat,
} from "../engine";
import { pill, serifFont, uiFont } from "../shared/look";
import { primaryButton, warmGlow } from "./look";
import { cardName, reasonFor } from "./reasons";
import {
	type Opponent,
	opponentLine,
	tableStrings,
	versusStrings,
} from "./strings";

type Row = { what: string; points: string; muted?: boolean };

/** Each side's colour, as Tailwind classes. */
const sideColours = {
	accent: { dot: "bg-accent", line: "border-accent", text: "text-accent" },
	opponent: {
		dot: "bg-opponent",
		line: "border-opponent",
		text: "text-opponent",
	},
} as const;

const RowList = ({
	heading,
	rows,
	none,
}: {
	heading: string;
	rows: Row[];
	none: string;
}) => {
	const headingId = useId();
	const shown: Row[] =
		rows.length > 0 ? rows : [{ what: none, points: "—", muted: true }];
	return (
		<>
			<h4
				id={headingId}
				className="mt-4 mb-0 text-xs uppercase tracking-[0.12em] font-normal text-ink-600"
			>
				{heading}
			</h4>
			<ul aria-labelledby={headingId} className="m-0 p-0 list-none">
				{shown.map((row, index) => (
					<li
						// Rows don't move or change while the ledger is shown.
						// biome-ignore lint/suspicious/noArrayIndexKey: see above
						key={index}
						className="flex items-baseline gap-3 py-2.25 border-b border-ledger-rule text-[15px]"
					>
						<span
							className={`flex-1 ${row.muted ? "text-ink-700" : "text-ink-200"}`}
						>
							{row.what}
						</span>{" "}
						<span className="font-bold text-ink-100">{row.points}</span>
					</li>
				))}
			</ul>
		</>
	);
};

/** One side's column: its Combinations, Complete Schools and total. */
const SideColumn = ({
	name,
	colour,
	side,
	tieNote,
	language,
}: {
	name: string;
	colour: keyof typeof sideColours;
	side: SideResult;
	/** Beside the Total in a game tied on points. */
	tieNote: string | null;
	language: Language;
}) => {
	const strings = versusStrings[language];
	const words = strings.ledger;
	const nameId = useId();
	const { dot, line, text } = sideColours[colour];

	return (
		<section
			aria-labelledby={nameId}
			className="flex flex-col bg-ledger border border-ledger-border rounded-2xl px-6.5 py-5.5"
		>
			<div className={`flex items-center gap-2.5 pb-3 border-b-2 ${line}`}>
				<span aria-hidden="true" className={`size-3 rounded-full ${dot}`} />
				<h3 id={nameId} className="m-0 text-xl font-bold text-ink-100">
					{name}
				</h3>
				<span className="ml-auto text-sm text-ink-500">
					{strings.combinations(side.combinations.length)}
				</span>
			</div>
			<RowList
				heading={words.combinations}
				none={words.noneThisGame}
				rows={side.combinations.map((combination) => ({
					what: reasonFor(combination, language),
					points: `+${combination.points}`,
				}))}
			/>
			<RowList
				heading={words.completeSchools}
				none={words.noneThisGame}
				rows={side.completeSchools.map(({ school, points }) => ({
					what: cardName(school, language),
					points: `+${points}`,
				}))}
			/>
			{side.compensationPoints > 0 && (
				<RowList
					heading={words.goingSecond}
					none={words.noneThisGame}
					rows={[
						{
							what: words.compensation,
							points: `+${side.compensationPoints}`,
						},
					]}
				/>
			)}
			<p
				data-testid="total"
				className="flex items-baseline gap-3 m-0 pt-3.5 mt-auto"
			>
				<span className="text-base font-bold">{words.total}</span>{" "}
				{tieNote !== null && (
					<>
						<span className="flex-1 text-[13px] text-ink-500">
							{tieNote}
						</span>{" "}
					</>
				)}
				<span
					className={`${serifFont} ml-auto text-[30px] font-semibold ${text}`}
				>
					{side.total}
				</span>
			</p>
		</section>
	);
};

/**
 * A Room's rematch: an offer the opponent accepts or declines, rather than a
 * new game at once. Spelled out here rather than imported, so Versus mode
 * doesn't depend on the Room's sessions; the Room's own status fits it.
 */
type RoomRematch = {
	/**
	 * - `none`: no offer stands.
	 * - `offered`: you offered and wait.
	 * - `received`: your opponent offered.
	 * - `declined`: your opponent declined your offer.
	 * - `left`: your opponent left the Room.
	 */
	status: "none" | "offered" | "received" | "declined" | "left";
	act: (action: "offer" | "accept" | "decline" | "cancel") => void;
};

/**
 * Where Rematch stands in a Room's ledger: what the rematch is at, said in a
 * live region, then the buttons that answer it.
 */
const RoomRematchButtons = ({
	language,
	rematch: { status, act },
}: {
	language: Language;
	rematch: RoomRematch;
}) => {
	const words = versusStrings[language].online.rematch;
	const saidId = useId();
	const said = {
		none: "",
		offered: words.offered,
		received: words.received,
		declined: words.declined,
		left: words.left,
	}[status];

	return (
		<fieldset
			aria-label={words.label}
			// Read with the button that takes focus, as the offer may be there
			// before the ledger opens, when the live region says nothing.
			aria-describedby={said ? saidId : undefined}
			className="flex flex-wrap justify-center items-center gap-3 m-0 p-0 border-0 min-w-0"
		>
			{/* Always there, so a screen reader hears each change of it. */}
			<output id={saidId} className="text-[15px] text-ink-200 empty:sr-only">
				{said}
			</output>
			{status === "offered" ? (
				<button
					type="button"
					onClick={() => act("cancel")}
					className={`${pill} h-12.5 px-5.5`}
				>
					{words.cancel}
				</button>
			) : status === "received" ? (
				<>
					<button
						type="button"
						onClick={() => act("accept")}
						className={`${primaryButton} h-12.5 px-6.5 text-base`}
					>
						{words.accept}
					</button>
					<button
						type="button"
						onClick={() => act("decline")}
						className={`${pill} h-12.5 px-5.5`}
					>
						{words.decline}
					</button>
				</>
			) : (
				<button
					type="button"
					disabled={status === "left"}
					onClick={() => act("offer")}
					// Yellow means "act here": once the opponent left, it is grey.
					className={
						status === "left"
							? `${pill} h-12.5 px-5.5 disabled:opacity-40 disabled:cursor-default`
							: `${primaryButton} h-12.5 px-6.5 text-base`
					}
				>
					{versusStrings[language].ledger.rematch}
				</button>
			)}
		</fieldset>
	);
};

/**
 * Focuses the first of the ledger's buttons that takes focus: Rematch, or
 * what stands in its place. Without scrolling: a long game opens the ledger
 * at its result, not its buttons.
 */
const focusFirstIn = (buttons: HTMLElement | null) =>
	buttons
		?.querySelector<HTMLElement>("button:not(:disabled), a")
		?.focus({ preventScroll: true });

type LedgerProps = {
	language: Language;
	result: GameResult;
	you: Seat;
	/** Who sits across the table: the Computer, or a Room opponent. */
	against: Opponent;
	/** How many turns each side took. */
	turnsEach: number;
	/** A new game with the same settings; no Rematch button without it. */
	onRematch?: () => void;
	/** In a Room, Rematch is an offer instead, and this is where it stands. */
	roomRematch?: RoomRematch;
	onChangeSettings: () => void;
	onSeeTable: () => void;
};

/**
 * The end of the game, as a full page over the table: who won and by how
 * much, then one column per side with every Combination and why it scored,
 * its Complete Schools and its total.
 */
const Ledger = ({
	language,
	result,
	you,
	against: who,
	turnsEach,
	onRematch,
	roomRematch,
	onChangeSettings,
	onSeeTable,
}: LedgerProps) => {
	const strings = tableStrings(language, who.kind);
	const words = strings.ledger;
	const titleId = useId();
	const buttonRow = useRef<HTMLDivElement>(null);
	useEffect(() => focusFirstIn(buttonRow.current), []);
	// A Room's rematch changes its buttons, and the one with focus may be gone:
	// the first button takes focus then, unless focus is elsewhere.
	const status = roomRematch?.status;
	const shownStatus = useRef(status);
	useEffect(() => {
		if (shownStatus.current === status) return;
		shownStatus.current = status;
		const focused = document.activeElement;
		const lost = focused === null || focused === document.body;
		const rematch = buttonRow.current?.querySelector("fieldset");
		if (lost || rematch?.contains(focused)) focusFirstIn(buttonRow.current);
	}, [status]);

	const opponent = otherSeat(you);
	const mine = result.sides[you];
	const theirs = result.sides[opponent];
	const title =
		result.winner === null
			? words.draw
			: result.winner === you
				? words.win
				: words.lose;

	/** In a tie on points, what each side's Combinations made did. */
	const tieNote = (seat: Seat) => {
		if (result.decidedBy === "score") return null;
		const made = result.sides[seat].combinations.length;
		const other = result.sides[otherSeat(seat)].combinations.length;
		return result.winner === seat
			? words.decidedBy(made, other)
			: words.made(made);
	};

	return (
		<section
			aria-labelledby={titleId}
			className={`fixed inset-0 z-40 overflow-y-auto bg-ground text-ink-100 ${uiFont}`}
			style={warmGlow()}
		>
			<div className="min-h-full flex flex-col items-center gap-6.5 px-5 pt-12 pb-10 lg:px-35">
				<div className="flex flex-col items-center gap-1.5 text-center">
					<p className="m-0 text-[13px] uppercase tracking-[0.14em] text-ink-500">
						{words.eyebrow(turnsEach)}
					</p>
					<h2
						id={titleId}
						className={`${serifFont} m-0 text-5xl sm:text-[64px] leading-tight font-semibold ${
							result.winner === you ? "text-accent" : "text-ink-50"
						}`}
					>
						{title}
					</h2>
					<p data-testid="score" className={`${serifFont} m-0 text-[28px]`}>
						<span className="sr-only">{strings.you} </span>
						<span className="text-accent">{mine.total}</span>{" "}
						<span aria-hidden="true" className="text-ink-800">
							–
						</span>{" "}
						<span className="sr-only">{strings.computer} </span>
						<span className="text-opponent">{theirs.total}</span>
					</p>
				</div>

				<div className="self-stretch grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
					<SideColumn
						name={strings.you}
						colour="accent"
						side={mine}
						tieNote={tieNote(you)}
						language={language}
					/>
					<SideColumn
						name={words.computerSide(opponentLine(language, who))}
						colour="opponent"
						side={theirs}
						tieNote={tieNote(opponent)}
						language={language}
					/>
				</div>

				<div
					ref={buttonRow}
					className="flex flex-wrap justify-center items-center gap-3 mt-auto"
				>
					{roomRematch ? (
						<RoomRematchButtons language={language} rematch={roomRematch} />
					) : (
						onRematch && (
							<button
								type="button"
								onClick={onRematch}
								className={`${primaryButton} h-12.5 px-6.5 text-base`}
							>
								{words.rematch}
							</button>
						)
					)}
					<button
						type="button"
						onClick={onChangeSettings}
						className={`${pill} h-12.5 px-5.5`}
					>
						{words.changeSettings}
					</button>
					<Link to="/" state={leavingGame} className={`${pill} h-12.5 px-5.5`}>
						{words.mainMenu}
					</Link>
					<button
						type="button"
						onClick={onSeeTable}
						className={`h-12.5 px-4.5 rounded-full bg-transparent text-[15px] font-medium text-ink-250 underline underline-offset-4 cursor-pointer ${focusRing}`}
					>
						{words.seeTable}
					</button>
				</div>
			</div>
		</section>
	);
};

export { Ledger };
export type { LedgerProps, RoomRematch };
