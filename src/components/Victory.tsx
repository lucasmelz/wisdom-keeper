import React, { useMemo } from "react";

import { useNavigate } from "react-router";
import { useSettings } from "../app/settings";
import { useGameState } from "../hooks/useGameState";

const Victory = () => {
	const { setVictory } = useGameState();
	const language = useSettings((settings) => settings.language);
	const navigate = useNavigate();

	const header = useMemo(() => {
		switch (language) {
			case "Portuguese":
				return "Você ganhou!";
			case "Spanish":
				return "¡Ganaste!";
			default:
				return "You won!";
		}
	}, [language]);

	const paragraph = useMemo(() => {
		switch (language) {
			case "Portuguese":
				return (
					<>
						Parabéns, você completou todas as combinações de cartas!
						<br />
						<br />A história da filosofia da Grécia antiga está preservada.
					</>
				);
			case "Spanish":
				return (
					<>
						¡Felicidades, has completado todas las combinaciones de cartas!
						<br />
						<br />
						La historia de la filosofía de la antigua Grecia está preservada.
					</>
				);
			default:
				return (
					<>
						Congratulations, you have completed all the card combinations!
						<br />
						<br />
						The history of ancient Greek philosophy is preserved.
					</>
				);
		}
	}, [language]);

	const returnToStart = useMemo(() => {
		switch (language) {
			case "Portuguese":
				return "Retornar ao Início";
			case "Spanish":
				return "Volver al Principio";
			default:
				return "Return to Beginning";
		}
	}, [language]);

	const visualizeBoard = useMemo(() => {
		switch (language) {
			case "Portuguese":
				return "Visualizar Tabuleiro";
			case "Spanish":
				return "Ver Tablero";
			default:
				return "View Board";
		}
	}, [language]);

	return (
		<div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 text-black">
			<div
				className="p-6 rounded-lg max-w-2xl bg-cover text-lg flex justify-center items-center flex-col gap-4"
				style={{ backgroundImage: 'url("assets/popupbackground.jpeg")' }}
			>
				<h1
					className="text-5xl font-semibold mb-2 text-green-600"
					style={{
						textShadow:
							"1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000",
					}}
				>
					{header}
				</h1>
				<p className="text-2xl indent-3 text-center mb-3">{paragraph}</p>
				<div className="flex gap-4">
					<button
						type="button"
						onClick={() => {
							setVictory(false);
						}}
						className={
							"px-4 py-2 rounded font-semibold bg-amber-700 hover:bg-amber-600 text-white cursor-pointer"
						}
					>
						{visualizeBoard}
					</button>
					<button
						type="button"
						onClick={() => {
							navigate("/");
						}}
						className={
							"px-4 py-2 rounded font-semibold bg-blue-700 text-white hover:bg-blue-600 cursor-pointer"
						}
					>
						{returnToStart}
					</button>
				</div>
			</div>
		</div>
	);
};

export { Victory };
