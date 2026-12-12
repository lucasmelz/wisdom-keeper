import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useStore } from "zustand";
import { LeaveGameGuard } from "../app/LeaveGameGuard";
import { useSettings } from "../app/settings";
import { useReducedMotion } from "../app/useReducedMotion";
import { cardTexts } from "../cards";
import { type Difficulty, otherSeat } from "../engine";
import { pill, uiFont } from "../shared/look";
import { DiscardCard } from "./DiscardCard";
import { EnlargedCard } from "./EnlargedCard";
import { HistoryDrawer, HistoryTab } from "./HistoryDrawer";
import { LeavePrompt } from "./LeavePrompt";
import { Ledger } from "./Ledger";
import { ScoreBar, type Turn } from "./ScoreBar";
import { ShortcutsSheet } from "./ShortcutsSheet";
import { TableScene } from "./TableScene";
import {
	type ComputerGameState,
	createComputerGame,
	fastTiming,
	humanTiming,
	yourMove,
} from "./computerGame";
import { keyLabel, warmGlow } from "./look";
import { versusStrings } from "./strings";

/** The warm glow behind the table. */
const glow = warmGlow("58%");

const turnOf = (state: ComputerGameState): Turn => {
	const { view, you, computer } = state;
	if (view.step === "over") return { kind: "over" };
	if (view.toAct !== you || computer.busy) return { kind: "computer" };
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

type VersusTableProps = {
	seed: number;
	difficulty: Difficulty;
	/** A Fast opponent: the Computer plays without its human-paced pauses. */
	fast: boolean;
	/** A new game with the same settings. */
	onRematch: () => void;
	/** Back to the setup page. */
	onChangeSettings: () => void;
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
 * One game against the Computer: the 3D table with the scoreboard bar, the
 * instruction line and the popups over it. Played by pointer or keyboard.
 */
const VersusTable = ({
	seed,
	difficulty,
	fast,
	onRematch,
	onChangeSettings,
}: VersusTableProps) => {
	const [store] = useState(() =>
		createComputerGame({
			seed,
			difficulty,
			timing: fast ? fastTiming : humanTiming,
		}),
	);
	const state = useStore(store);
	const language = useSettings((settings) => settings.language);
	const reducedMotion = useReducedMotion();
	const navigate = useNavigate();
	const strings = versusStrings[language];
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
			if (ledgerOpenNow.current || leaveKeyAlone(event)) return;
			if (!store.getState().pressKey(event.key)) return;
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
	}, [store]);

	const { view, you, selected, enlarged, help, history, formed, computer } =
		state;
	const opponent = otherSeat(you);
	const turn = turnOf(state);
	const canMove = yourMove(state);
	const nameOf = (id: string) => cardTexts[language][id]?.name ?? id;

	const instruction = (() => {
		if (turn.kind === "computer")
			return formed?.seat === you
				? strings.instructions.combination
				: strings.instructions.computer;
		if (turn.kind !== "yours") return "";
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
			<LeaveGameGuard when={!over} Prompt={LeavePrompt} />
			<h1 className="sr-only">{strings.title}</h1>
			{/* The whole table, put out of reach while the ledger covers it. */}
			<div inert={ledgerOpen} className="absolute inset-0">
				<div className="absolute inset-0">
					<TableScene
						language={language}
						view={view}
						events={state.events}
						selected={selected}
						enlarged={enlarged}
						computerTakes={computer.takes}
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

				{turn.kind === "computer" && (
					// Your side of the table dims while the Computer plays.
					<div className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none bg-linear-to-t from-ground/55 from-40% to-transparent" />
				)}
				{turn.kind === "yours" && turn.step === "discard" && (
					// The table dims, all but your Hand, to pick the Card that goes.
					<div className="absolute inset-x-0 top-16 bottom-0 z-10 pointer-events-none bg-linear-to-b from-ground/70 from-60% to-transparent to-80%" />
				)}

				<div className="absolute inset-x-0 top-0 z-20">
					<ScoreBar
						language={language}
						you={{
							score: view.scores[you],
							combinations: view.combinations[you].length,
						}}
						opponent={{
							score: view.scores[opponent],
							combinations: view.combinations[opponent].length,
							hand: view.opponentHandSize,
						}}
						difficulty={difficulty}
						turn={turn}
						onHelp={() => state.setHelp(true)}
						onLeave={() => void navigate("/")}
					/>
					<p
						data-testid="instruction"
						className="m-0 mt-2 text-center text-base text-ink-200"
					>
						{instruction}
					</p>
				</div>

				{turn.kind === "yours" && (
					<p className="absolute left-7 bottom-9 m-0 text-[13px] text-ink-700">
						{strings.enlargeHint}
					</p>
				)}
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
					difficulty={difficulty}
					turnsEach={Math.ceil(view.turn / 2)}
					onRematch={onRematch}
					onChangeSettings={onChangeSettings}
					onSeeTable={() => setLedgerShown(false)}
				/>
			)}
		</div>
	);
};

export { VersusTable };
