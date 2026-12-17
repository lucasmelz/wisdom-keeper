import { useEffect, useRef, useState } from "react";
import { type StoreApi, useStore } from "zustand";
import { LeaveGameGuard } from "../app/LeaveGameGuard";
import { useSettings } from "../app/settings";
import { useReducedMotion } from "../app/useReducedMotion";
import { cardTexts } from "../cards";
import { otherSeat } from "../engine";
import { pill, roundButton, uiFont } from "../shared/look";
import { Announcer } from "./Announcer";
import { DiscardCard } from "./DiscardCard";
import { EnlargedCard } from "./EnlargedCard";
import { type HeldUp, OpponentDisconnected } from "./HeldUp";
import { HistoryDrawer, HistoryTab } from "./HistoryDrawer";
import { ComputerLeavePrompt, RoomLeavePrompt } from "./LeavePrompt";
import { Ledger, type RoomRematch } from "./Ledger";
import { ScoreBar, type Turn } from "./ScoreBar";
import { ShortcutsSheet } from "./ShortcutsSheet";
import { TableScene } from "./TableScene";
import {
	type BoardViewStore,
	createBoardView,
	isZoomed,
	maxZoom,
	zoomStep,
} from "./boardView";
import { keyLabel, warmGlow } from "./look";
import { type Opponent, tableStrings } from "./strings";
import { type TableGame, type TableGameState, yourMove } from "./tableGame";

/** The warm glow behind the table. */
const glow = warmGlow("58%");

const turnOf = (state: TableGameState, held: HeldUp | null): Turn => {
	const { view, you, opponent } = state;
	if (view.step === "over") return { kind: "over" };
	if (held) return { kind: "held" };
	if (view.toAct !== you || opponent.busy) return { kind: "opponent" };
	return { kind: "yours", step: view.step };
};

/**
 * Keys that belong to a focused control, or to the leave prompt, which takes
 * every key while it is open, wherever focus is.
 */
const leaveKeyAlone = (event: KeyboardEvent) => {
	if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey)
		return true;
	if (document.querySelector('[role="alertdialog"]')) return true;
	const target = event.target instanceof Element ? event.target : null;
	const control = target?.closest("button, a, input, select, textarea");
	return (event.key === "Enter" || event.key === " ") && control != null;
};

type GameTableProps = {
	/** The game as the table shows it, and its driver. */
	store: StoreApi<TableGame>;
	/** Who sits across the table. */
	against: Opponent;
	/** A new game with the same settings; the ledger has no Rematch without it. */
	onRematch?: () => void;
	/** In a Room, Rematch is an offer instead, and this is where it stands. */
	roomRematch?: RoomRematch;
	/**
	 * In a Room: what holds the game up, or null. The table it shows is locked
	 * by its driver.
	 */
	held?: HeldUp | null;
	/** Back to the setup page. */
	onChangeSettings: () => void;
	/**
	 * Runs when the player confirms leaving a game still on, before the page
	 * goes: a Room tells its opponent.
	 */
	onLeaveGame?: () => void;
};

/** The board view's keys: + and − zoom on the middle of the view, 0 zooms out. */
const boardKey = (board: BoardViewStore, key: string) => {
	if (key === "0") board.reset();
	else if (key === "+" || key === "=") board.zoomBy(zoomStep);
	else if (key === "-" || key === "_") board.zoomBy(1 / zoomStep);
	else return false;
	return true;
};

const ViewIcon = ({ d }: { d: string }) => (
	<svg
		width={16}
		height={16}
		viewBox="0 0 16 16"
		aria-hidden="true"
		fill="none"
		stroke="currentColor"
		strokeWidth={1.6}
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		<path d={d} />
	</svg>
);

/**
 * Zoom in, zoom out, and back to the whole table, at the bottom right of the
 * view, above Play nothing and below the history tab.
 */
const ViewButtons = ({
	strings,
	board,
	zoomed,
	zoomedAll,
}: {
	strings: { zoomIn: string; zoomOut: string; reset: string };
	board: BoardViewStore;
	zoomed: boolean;
	/** True when the view is zoomed in as far as it goes. */
	zoomedAll: boolean;
}) => {
	const button = `${roundButton} disabled:opacity-40 disabled:cursor-default disabled:hover:bg-coal-900`;
	return (
		<div className="absolute right-7 bottom-24 z-20 flex flex-col gap-2">
			<button
				type="button"
				aria-label={`${strings.zoomIn} (+)`}
				title={`${strings.zoomIn} (+)`}
				disabled={zoomedAll}
				onClick={() => board.zoomBy(zoomStep)}
				className={button}
			>
				<ViewIcon d="M8 3v10M3 8h10" />
			</button>
			<button
				type="button"
				aria-label={`${strings.zoomOut} (−)`}
				title={`${strings.zoomOut} (−)`}
				disabled={!zoomed}
				onClick={() => board.zoomBy(1 / zoomStep)}
				className={button}
			>
				<ViewIcon d="M3 8h10" />
			</button>
			<button
				type="button"
				aria-label={`${strings.reset} (0)`}
				title={`${strings.reset} (0)`}
				disabled={!zoomed}
				onClick={board.reset}
				className={button}
			>
				<ViewIcon d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
			</button>
		</div>
	);
};

/** On the table once the game is over and the ledger put away. */
const BackToLedger = ({
	label,
	onClick,
}: {
	label: string;
	onClick: () => void;
}) => {
	const button = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		button.current?.focus();
	}, []);
	return (
		<button
			ref={button}
			type="button"
			onClick={onClick}
			className={`${pill} absolute right-7 bottom-7 h-12`}
		>
			{label}
		</button>
	);
};

/**
 * One Versus game, against the Computer or in a Room: the 3D table with the
 * scoreboard bar, the instruction line and the popups over it. Played by
 * pointer or keyboard.
 */
const GameTable = ({
	store,
	against,
	onRematch,
	roomRematch,
	held,
	onChangeSettings,
	onLeaveGame,
}: GameTableProps) => {
	const state = useStore(store);
	const [board] = useState(createBoardView);
	const zoomed = useStore(board, isZoomed);
	const zoomedAll = useStore(board, (view) => view.zoom >= maxZoom - 0.001);
	const language = useSettings((settings) => settings.language);
	const reducedMotion = useReducedMotion();
	// The Settings panel: while it is open, the table's keys wait and the bar
	// sits above every overlay of the table.
	const [settingsOpen, setSettingsOpen] = useState(false);
	const settingsOpenNow = useRef(settingsOpen);
	settingsOpenNow.current = settingsOpen;
	const settingsButton = useRef<HTMLButtonElement>(null);
	const strings = tableStrings(language, against.kind);
	// Shown at the end of the game, until put away to see the table.
	const [ledgerShown, setLedgerShown] = useState(true);
	const over = state.view.result !== null;
	const ledgerOpen = over && ledgerShown;
	// Read by the key listener: the table's keys wait while the ledger shows.
	const ledgerOpenNow = useRef(ledgerOpen);
	ledgerOpenNow.current = ledgerOpen;

	useEffect(() => {
		store.getState().start();
		return () => store.getState().dispose();
	}, [store]);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (
				ledgerOpenNow.current ||
				settingsOpenNow.current ||
				leaveKeyAlone(event)
			)
				return;
			const game = store.getState();
			if (
				!game.pressKey(event.key) &&
				(game.help || !boardKey(board.getState(), event.key))
			)
				return;
			event.preventDefault();
			// A game key turns you to the table: a bar button keeps no focus,
			// so the next Enter plays rather than pressing that button.
			const focused = document.activeElement;
			if (
				focused instanceof HTMLElement &&
				focused !== document.body &&
				!focused.closest('dialog, [role="alertdialog"]')
			)
				focused.blur();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [store, board]);

	const { view, you, selected, enlarged, help, history, formed, opponent } =
		state;
	const opponentSeat = otherSeat(you);
	const turn = turnOf(state, held ?? null);
	const canMove = yourMove(state);
	const nameOf = (id: string) => cardTexts[language][id]?.name ?? id;

	const instruction = (() => {
		if (turn.kind === "held")
			return held?.kind === "reconnecting"
				? strings.online.heldUp.connectionLost
				: strings.online.heldUp.waiting;
		if (turn.kind === "opponent")
			return formed?.seat === you
				? strings.instructions.combination
				: strings.instructions.computer;
		if (turn.kind !== "yours") return "";
		if (state.pending) return strings.online.pending;
		if (turn.step === "draw") {
			const agora = view.rules.agoraSize;
			if (view.compensationDraw)
				return strings.instructions.drawCompensation(agora);
			return view.deckSize > 0
				? strings.instructions.draw(agora)
				: strings.instructions.drawAgora(agora);
		}
		if (turn.step === "play")
			return selected === null
				? strings.instructions.play(view.hand.length)
				: strings.instructions.playLifted;
		return strings.instructions.discard;
	})();

	return (
		<div
			className={`fixed inset-0 overflow-hidden text-ink-100 bg-ground ${uiFont}`}
			style={glow}
		>
			<LeaveGameGuard
				when={!over}
				Prompt={
					against.kind === "computer" ? ComputerLeavePrompt : RoomLeavePrompt
				}
				onLeave={onLeaveGame}
				onStay={() => settingsButton.current?.focus()}
			/>
			<h1 className="sr-only">{strings.title}</h1>
			{/* Outside the inert table, so the game's end is read with the ledger. */}
			<Announcer
				language={language}
				opponent={against.kind}
				said={state.said}
			/>
			{/* The whole table, put out of reach while the ledger covers it. */}
			<div inert={ledgerOpen} className="absolute inset-0">
				<div className="absolute inset-0">
					<TableScene
						language={language}
						opponent={against.kind}
						board={board}
						view={view}
						events={state.events}
						selected={selected}
						enlarged={enlarged}
						opponentTakes={opponent.takes}
						formed={formed}
						yourMove={canMove}
						reducedMotion={reducedMotion}
						onDeck={state.drawDeck}
						onAgora={state.drawAgora}
						onHand={state.tapHand}
						onArea={state.tapArea}
						onEnlarge={state.enlarge}
						dropTarget={state.dropTarget}
						onDrop={state.drop}
					/>
				</div>

				{turn.kind === "opponent" && (
					// Your side of the table dims while the opponent plays.
					<div className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none bg-linear-to-t from-ground/55 from-40% to-transparent" />
				)}
				{turn.kind === "yours" && turn.step === "discard" && (
					// The table dims, all but your Hand, to pick the Card that goes.
					<div className="absolute inset-x-0 top-16 bottom-0 z-10 pointer-events-none bg-linear-to-b from-ground/70 from-60% to-transparent to-80%" />
				)}

				{turn.kind === "held" && (
					// The table stays on show under the dim: lightly while this side
					// reconnects, darker while the opponent is away.
					<div
						className={`absolute inset-x-0 top-16 bottom-0 z-10 pointer-events-none ${held?.kind === "reconnecting" ? "bg-ground/25" : "bg-ground/60"}`}
					/>
				)}

				<div
					className={`absolute inset-x-0 top-0 ${settingsOpen ? "z-[60]" : "z-20"}`}
				>
					<ScoreBar
						language={language}
						you={{
							score: view.scores[you],
							combinations: view.combinations[you].length,
						}}
						opponent={{
							score: view.scores[opponentSeat],
							combinations: view.combinations[opponentSeat].length,
							hand: view.opponentHandSize,
						}}
						against={against}
						turn={turn}
						held={held === undefined || turn.kind === "held" ? held : null}
						onHelp={() => state.setHelp(true)}
						settingsButton={settingsButton}
						onSettingsOpen={setSettingsOpen}
					/>
					<p
						data-testid="instruction"
						className="m-0 mt-2 text-center text-base text-ink-200"
					>
						{instruction}
					</p>
				</div>

				<div className="absolute left-7 bottom-9 flex flex-col gap-1 text-[13px] text-ink-700 pointer-events-none">
					<p className="m-0">
						{zoomed ? strings.view.panHint : strings.view.zoomHint}
					</p>
					{turn.kind === "yours" && (
						<p className="m-0">{strings.enlargeHint}</p>
					)}
				</div>
				<ViewButtons
					strings={strings.view}
					board={board.getState()}
					zoomed={zoomed}
					zoomedAll={zoomedAll}
				/>
				{turn.kind === "yours" && turn.step === "play" && (
					<button
						type="button"
						aria-label={`${strings.playNothing} (P)`}
						onClick={state.playNothing}
						className={`${pill} absolute right-7 bottom-7 h-12`}
					>
						{strings.playNothing}
						<span aria-hidden="true" className={keyLabel}>
							P
						</span>
					</button>
				)}

				{turn.kind === "yours" && turn.step === "discard" && (
					<div className="absolute inset-x-0 top-[30%] z-20 flex justify-center pointer-events-none [&>*]:pointer-events-auto">
						<DiscardCard
							language={language}
							handSize={view.hand.length}
							handLimit={view.rules.handLimit}
							picked={selected === null ? null : nameOf(selected)}
							onDiscard={state.confirm}
						/>
					</div>
				)}

				{turn.kind === "held" && held?.kind === "opponentDisconnected" && (
					<div className="absolute inset-x-0 top-[30%] z-30 flex justify-center px-5 pointer-events-none [&>*]:pointer-events-auto">
						<OpponentDisconnected
							language={language}
							onKeepWaiting={held.onKeepWaiting}
							onEndGame={held.onEndGame}
						/>
					</div>
				)}

				{/* The tab gives way to the drawer, and to the Discard card. */}
				{!history && !(turn.kind === "yours" && turn.step === "discard") && (
					<HistoryTab
						language={language}
						onOpen={() => state.setHistory(true)}
					/>
				)}
				{history && !ledgerOpen && (
					<HistoryDrawer
						language={language}
						opponent={against.kind}
						combinations={view.combinations}
						you={you}
						onClose={() => state.setHistory(false)}
					/>
				)}

				{/* Neither shows over the ledger, should the game end under them. */}
				{enlarged !== null && !ledgerOpen && (
					<EnlargedCard id={enlarged} language={language} />
				)}

				{help && !ledgerOpen && (
					<div className="absolute inset-0 z-50 flex items-start justify-center pt-36 bg-ground/60">
						<ShortcutsSheet
							language={language}
							agoraSize={view.rules.agoraSize}
							handLimit={view.rules.handLimit}
							onClose={() => state.setHelp(false)}
						/>
					</div>
				)}

				{over && !ledgerShown && (
					<BackToLedger
						label={strings.ledger.backToLedger}
						onClick={() => setLedgerShown(true)}
					/>
				)}
			</div>

			{view.result && ledgerOpen && (
				<Ledger
					language={language}
					result={view.result}
					you={you}
					against={against}
					turnsEach={Math.ceil(view.turn / 2)}
					onRematch={onRematch}
					roomRematch={roomRematch}
					onChangeSettings={onChangeSettings}
					onSeeTable={() => setLedgerShown(false)}
				/>
			)}
		</div>
	);
};

export { GameTable };
