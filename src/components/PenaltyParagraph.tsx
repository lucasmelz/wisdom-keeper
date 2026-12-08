// biome-ignore lint/style/useImportType:
import React, { useMemo } from "react";
import type { Language } from "../types/types";

type PenaltyParagraphProps = {
	language: Language;
	year: number;
	philosophers: string[];
	quizzesLeft: number;
};

const PenaltyParagraph: React.FC<PenaltyParagraphProps> = ({
	language,
	year,
	philosophers,
	quizzesLeft,
}) => {
	const and = useMemo(() => {
		switch (language) {
			case "Portuguese": {
				return " e ";
			}
			case "Spanish": {
				return " y ";
			}
			default: {
				return " and ";
			}
		}
	}, [language]);

	const philosophersList = philosophers.join(and);

	const singularOrPlural = useMemo(() => {
		switch (language) {
			case "Portuguese": {
				if (philosophers.length > 1) {
					return " já deveriam ";
				}
				return " já deveria ";
			}
			default: {
				if (philosophers.length > 1) {
					return " ya deberían ";
				}
				return " ya debería ";
			}
		}
	}, [language, philosophers.length]);

	switch (language) {
		case "Portuguese":
			return (
				<p className="mb-6 text-xl">
					Ops, estamos em {year} AEC, {philosophersList} {singularOrPlural} ter
					nascido. A partir de agora, o tempo passará {philosophers.length} ano
					{philosophers.length > 1 ? "s " : " "}
					mais rápido para cada carta comprada. Você pode evitar isso fazendo o
					quiz ou aceitar a penalidade.{" "}
					<b>
						Você tem <span className="text-red-600">{quizzesLeft}</span> quizzes
						restantes.
					</b>
				</p>
			);
		case "Spanish":
			return (
				<p className="mb-6 text-xl">
					¡Ups!, estamos en el año {year} AEC, {philosophersList}{" "}
					{singularOrPlural}
					haber nacido. A partir de ahora el tiempo pasará {philosophers.length}{" "}
					año{philosophers.length > 1 ? "s " : " "} más rápido por cada carta
					robada. Puedes evitarlo tomando el cuestionario o aceptar la
					penalización.{" "}
					<b>
						Te quedan <span className="text-red-600">{quizzesLeft}</span>{" "}
						cuestionarios.
					</b>
				</p>
			);
		default:
			return (
				<p className="mb-6 text-xl">
					Oops, it's {year} BCE, {philosophersList} should have been born
					already. Time now will pass {philosophers.length} year
					{philosophers.length > 1 ? "s " : " "} faster every time a card is
					drawn. You can prevent that by taking the quiz, or you can accept the
					penalty.{" "}
					<b>
						You have <span className="text-red-600">{quizzesLeft}</span> quizzes
						left.
					</b>
				</p>
			);
	}
};

export { PenaltyParagraph };
