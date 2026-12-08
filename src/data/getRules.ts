import type { Language } from "../types/types";

const header = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Instruções";
		}
		case "Spanish": {
			return "Instrucciones";
		}
		default:
			return "Instructions";
	}
};

const firstParagraph = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Você é um viajante do tempo enviado à Grécia Antiga com uma tarefa muito importante: garantir que a história da filosofia se desenrole exatamente como aconteceu, sem nenhuma disrupção na linha do tempo.";
		}
		case "Spanish": {
			return "Eres un viajero en el tiempo enviado a la Antigua Grecia con una tarea muy importante: debes asegurarte de que la historia de la filosofía se desarrolle exactamente como ocurrió, sin ninguna alteración en la línea temporal.";
		}
		default:
			return "You are a time traveler sent to Ancient Greece with a very important task: you need to make sure that the history of philosophy will unravel exactly the way it happened, without any disruptions in the timeline.";
	}
};

const secondParagraph = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Para isso, você precisa jogar as cartas dos filósofos, suas principais ideias e escolas de pensamento. Você deve posicionar a carta de cada filósofo no tabuleiro antes que o ano de seu nascimento ocorra no jogo.";
		}
		case "Spanish": {
			return "Para lograrlo, debes jugar las cartas de los filósofos, sus principales ideas y escuelas de pensamiento. Debes colocar la carta de cada filósofo en el tablero antes de que ocurra el año de su nacimiento en el juego.";
		}
		default:
			return "In order to do that, you need to play the cards of philosophers, their main ideas and schools of thought. You must place each philosopher's card on the board before their actual birth year occurs in the game.";
	}
};

const firstRule = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Mova-se pelo tabuleiro usando as setas ou teclas A, W, S, D.";
		}
		case "Spanish": {
			return "Muévete por el tablero usando las teclas de flecha o A, W, S, D.";
		}
		default:
			return "Move across the board using arrow keys or A, W, S, D keys.";
	}
};

const secondRule = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "O jogo começa em 700 a.C.";
		}
		case "Spanish": {
			return "El juego comienza en el año 700 a.C.";
		}
		default:
			return "The game begins in 700 BCE.";
	}
};

const thirdRule = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Inicialmente, a cada carta comprada, 10 anos se passarão.";
		}
		case "Spanish": {
			return "Inicialmente, por cada carta robada, pasarán 10 años.";
		}
		default:
			return "Initially, for every card drawn, 10 years will pass.";
	}
};

const fourthRule = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Um turno consiste em comprar uma nova carta. Cada vez que uma carta é comprada, o tempo avança de acordo.";
		}
		case "Spanish": {
			return "Un turno consiste en robar una nueva carta. Cada vez que se roba una carta, el tiempo avanza en consecuencia.";
		}
		default:
			return "A turn consists of drawing a new card. Each time a card is drawn, time advances accordingly.";
	}
};

const fifthRule = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Se a carta de um filósofo não for jogada antes de seu ano de nascimento histórico, a passagem do tempo acelera em 1 ano por turno.";
		}
		case "Spanish": {
			return "Si la carta de un filósofo no se juega antes de su año de nacimiento histórico, el paso del tiempo se acelera en 1 año por turno.";
		}
		default:
			return "If a philosopher's card has not been played before their historical birth year, the passage of time speeds up by 1 year per turn.";
	}
};

const sixthRule = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Jogar um filósofo junto com sua ideia ou escola de pensamento associada desacelera o tempo em 1 ano por turno (mínimo: 1 ano por turno).";
		}
		case "Spanish": {
			return "Jugar un filósofo junto con su idea o escuela de pensamiento asociada ralentiza el tiempo en 1 año por turno (mínimo: 1 año por turno).";
		}
		default:
			return "Playing a philosopher alongside their associated idea or school of thought slows time by 1 year per turn (minimum: 1 year per turn).";
	}
};

export {
	header,
	firstParagraph,
	secondParagraph,
	firstRule,
	secondRule,
	thirdRule,
	fourthRule,
	fifthRule,
	sixthRule,
};
