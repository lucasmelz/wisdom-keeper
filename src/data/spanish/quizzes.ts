import type { Quiz } from "../../types/types";

const quizzes: Quiz[] = [
	{
		question:
			"¿Qué filósofo argumentó que el agua era el principio fundamental de todas las cosas?",
		options: ["Anaxímenes", "Tales", "Heráclito", "Anaximandro"],
		correctAnswer: 1, // Index of "Tales"
		isAnswered: false,
	},
	{
		question: "¿Cuál era el principio principal de la escuela Heraclitiana?",
		options: [
			"Todo está hecho de átomos",
			"La realidad es un ser inmutable",
			"Todo está en constante cambio",
			"Los números organizan el universo",
		],
		correctAnswer: 2, // Index of "Todo está en constante cambio"
		isAnswered: false,
	},
	{
		question: "Según la Teoría de las Formas de Platón, el mundo físico es:",
		options: [
			"La única realidad que existe",
			"Un reflejo imperfecto del mundo de las Formas",
			"Hecho enteramente de agua",
			"Compuesto de átomos indivisibles",
		],
		correctAnswer: 1, // Index of "Un reflejo imperfecto..."
		isAnswered: false,
	},
	{
		question: "¿Qué explicaba la teoría de las 'Cuatro Causas' de Aristóteles?",
		options: [
			"Los cuatro elementos de la naturaleza",
			"Las cuatro estaciones",
			"Las cuatro virtudes cardinales",
			"Los cuatro aspectos que explican la existencia de todo",
		],
		correctAnswer: 3, // Index of "Los cuatro aspectos..."
		isAnswered: false,
	},
	{
		question: "¿Cuál fue la principal contribución de Leucipo y Demócrito?",
		options: [
			"La teoría de los átomos",
			"La teoría de las Formas",
			"El concepto de apeiron",
			"El justo medio",
		],
		correctAnswer: 0, // Index of "La teoría de los átomos"
		isAnswered: false,
	},
	{
		question:
			"¿Cuál era el concepto de Anaximandro sobre el principio primordial de la realidad?",
		options: ["Agua", "Aire", "El apeiron (ilimitado)", "Fuego"],
		correctAnswer: 2, // Index of "El apeiron"
		isAnswered: false,
	},
	{
		question:
			"¿Cuál fue el significativo descubrimiento astronómico de Anaxímenes?",
		options: [
			"La Tierra es redonda",
			"La luz de la luna es reflejo del sol",
			"Los planetas orbitan el sol",
			"Las estrellas son soles distantes",
		],
		correctAnswer: 1, // Index of "La luz de la luna es reflejo del sol"
		isAnswered: false,
	},
	{
		question:
			"¿Cuál era la principal creencia de la Escuela Eleática sobre la realidad?",
		options: [
			"La realidad está hecha de átomos",
			"La realidad está en constante cambio",
			"La realidad está hecha de números",
			"La realidad es un ser único e inmutable",
		],
		correctAnswer: 3, // Index of "La realidad es un ser único e inmutable"
		isAnswered: false,
	},
	{
		question:
			"¿Cuál era la idea central de la Escuela Pitagórica sobre el universo?",
		options: [
			"El universo está hecho de agua",
			"Los números organizan el universo",
			"El universo está en constante cambio",
			"El universo está hecho de átomos",
		],
		correctAnswer: 1, // Index of "Los números organizan el universo"
		isAnswered: false,
	},
	{
		question: "¿Cuál era el famoso principio de Sócrates sobre la sabiduría?",
		options: [
			"El conocimiento es poder",
			"La sabiduría viene de los libros",
			"Conócete a ti mismo",
			"El aprendizaje nunca termina",
		],
		correctAnswer: 2, // Index of "Conócete a ti mismo"
		isAnswered: false,
	},
	{
		question: "¿Qué es el 'Justo Medio' de Aristóteles?",
		options: [
			"Una fórmula matemática",
			"Un tipo de argumento lógico",
			"La virtud como punto medio entre extremos",
			"Una medida de objetos físicos",
		],
		correctAnswer: 2, // Index of "La virtud como punto medio..."
		isAnswered: false,
	},
	{
		question:
			"¿Cuál era la concepción de Jenócrates sobre la unidad y la dualidad?",
		options: [
			"Son conceptos matemáticos",
			"Unidad como deidad masculina en el cielo, dualidad como madre de los dioses",
			"Son fuerzas físicas",
			"Son tipos de argumentos",
		],
		correctAnswer: 1, // Index of "Unidad como deidad masculina..."
		isAnswered: false,
	},
	{
		question: "Según Anaxágoras, ¿qué es la homeomería?",
		options: [
			"Un tipo de gobierno",
			"Un teorema matemático",
			"Las partes más pequeñas de la materia comparten propiedades con sus sustancias",
			"Un método de enseñanza",
		],
		correctAnswer: 2, // Index of "Las partes más pequeñas..."
		isAnswered: false,
	},
	{
		question: "¿Cuál era la visión de Espeusipo sobre el arte?",
		options: [
			"El arte es puramente emocional",
			"El arte está fundamentado en la razón",
			"El arte es inspiración divina",
			"El arte carece de sentido",
		],
		correctAnswer: 1, // Index of "El arte está fundamentado en la razón"
		isAnswered: false,
	},
	{
		question: "¿Cuál era el enfoque principal de la Escuela Peripatética?",
		options: [
			"Matemática pura",
			"Teoría política",
			"Ciencia natural, lógica y ética a través de la observación empírica",
			"Estudios religiosos",
		],
		correctAnswer: 2, // Index of "Ciencia natural, lógica y ética..."
		isAnswered: false,
	},
];

export { quizzes };
