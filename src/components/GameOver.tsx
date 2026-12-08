import React, { useMemo } from "react";

import { useNavigate } from "react-router";
import { useSettings } from "../app/settings";

const GameOver = () => {
	const language = useSettings((settings) => settings.language);
	const navigate = useNavigate();

	const paragraph = useMemo(() => {
		switch (language) {
			case "Portuguese":
				return (
					<>
						Estamos em 335 AEC, data de nascimento de Estratão de Lâmpsaco, o
						último filósofo deste jogo.
						<br />
						<br />
						Infelizmente você não conseguiu completar todas as combinações de
						cartas a tempo.
					</>
				);
			case "Spanish":
				return (
					<>
						Estamos en 335 a.C., fecha de nacimiento de Estratón de Lámpsaco, el
						último filósofo de este juego.
						<br />
						<br />
						Lamentablemente, no lograste completar todas las combinaciones de
						cartas a tiempo.
					</>
				);
			default:
				return (
					<>
						We are in 335 BCE, the birth date of Strato of Lampsacus, the last
						philosopher in this game.
						<br />
						<br />
						Unfortunately, you did not complete all the card combinations in
						time.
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

	return (
		<div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 text-black">
			<div
				className="p-6 rounded-lg max-w-2xl bg-cover text-lg flex justify-center items-center flex-col gap-4"
				style={{ backgroundImage: 'url("assets/popupbackground.jpeg")' }}
			>
				<h1
					className="text-5xl font-semibold mb-2 text-red-500"
					style={{
						textShadow:
							"1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000",
					}}
				>
					Game Over
				</h1>
				<p className="text-2xl indent-3 text-center mb-3">{paragraph}</p>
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
	);
};

export { GameOver };
