import { useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import { leavingGame } from "../app/LeaveGameGuard";
import type { Language } from "../cards";
import type { GameResult, Seat } from "../engine";
import { HouseIcon, pill, serifFont } from "../shared/look";
import { popup, primaryButton } from "./look";
import { versusStrings } from "./strings";

/** The end of the game: who won, the final score, and what next. */
const GameOverCard = ({
	language,
	result,
	you,
	onPlayAgain,
}: {
	language: Language;
	result: GameResult;
	you: Seat;
	onPlayAgain: () => void;
}) => {
	const strings = versusStrings[language].gameOver;
	const titleId = useId();
	const playAgain = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		playAgain.current?.focus();
	}, []);

	const opponent: Seat = you === 0 ? 1 : 0;
	const mine = result.sides[you];
	const theirs = result.sides[opponent];
	const title =
		result.winner === null
			? strings.draw
			: result.winner === you
				? strings.win
				: strings.lose;
	return (
		<dialog
			open
			aria-modal="true"
			aria-labelledby={titleId}
			className={`${popup} static m-0 max-w-none max-h-none text-ink-100 w-120 items-center text-center gap-3`}
		>
			<h2
				id={titleId}
				className={`${serifFont} m-0 text-4xl font-semibold text-ink-50`}
			>
				{title}
			</h2>
			<p className={`${serifFont} m-0 text-xl text-ink-200`}>
				{strings.score(mine.total, theirs.total)}
			</p>
			{result.decidedBy === "combinations" && (
				<p className="m-0 text-sm text-ink-400">
					{strings.tiebreak(
						mine.combinations.length,
						theirs.combinations.length,
					)}
				</p>
			)}
			<div className="flex gap-2.5 justify-center mt-2">
				<button
					ref={playAgain}
					type="button"
					onClick={onPlayAgain}
					className={primaryButton}
				>
					{strings.playAgain}
				</button>
				<Link to="/" state={leavingGame} className={`${pill} h-12`}>
					<HouseIcon />
					{strings.mainMenu}
				</Link>
			</div>
		</dialog>
	);
};

export { GameOverCard };
