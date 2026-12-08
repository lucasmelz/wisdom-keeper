import type { Language } from "../types/types";

const unfulfilledDependencyToast = (
	language: Language,
	unfulfilledDependencies: string[],
): string => {
	switch (language) {
		case "Portuguese": {
			return `Para usar esta carta, ${unfulfilledDependencies.join(" ou ")} deve estar presente no tabuleiro.`;
		}
		case "Spanish": {
			return `Para usar esta carta, ${unfulfilledDependencies.join(" o ")} debe estar presente en el tablero.`;
		}
		default: {
			return `To use this card, ${unfulfilledDependencies.join(" or ")} should be present on the board.`;
		}
	}
};

const timeAccelerationToast = (
	language: Language,
	year: number,
	remainingPhilosophers: string[],
): string => {
	switch (language) {
		case "Portuguese": {
			return `Estamos em ${year} AEC, ${remainingPhilosophers.join(" e ")} ${remainingPhilosophers.length > 1 ? "deveriam estar presentes" : "deveria estar presente"} no tabuleiro. O tempo agora passará ${remainingPhilosophers.length} ${remainingPhilosophers.length === 1 ? "ano" : "anos"} mais rápido para cada carta comprada.`;
		}
		case "Spanish": {
			return `Estamos en el año ${year} AEC, ${remainingPhilosophers.join(" y ")} ${remainingPhilosophers.length > 1 ? "deberían estar presentes" : "debería estar presente"} en el tablero. El tiempo ahora pasará ${remainingPhilosophers.length} ${remainingPhilosophers.length === 1 ? "año" : "años"} más rápido por cada carta robada.`;
		}
		default: {
			return `It's ${year} BCE, ${remainingPhilosophers.join(" and ")} ${remainingPhilosophers.length > 1 ? "should be" : "should be"} present on the board. Time now will pass ${remainingPhilosophers.length} ${remainingPhilosophers.length === 1 ? "year" : "years"} faster for every drawn card.`;
		}
	}
};

export { unfulfilledDependencyToast, timeAccelerationToast };
