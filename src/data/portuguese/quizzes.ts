import type { Quiz } from "../../types/types";

const quizzes: Quiz[] = [
	{
		question:
			"Qual filósofo argumentou que a água era o princípio fundamental de todas as coisas?",
		options: ["Anaxímenes", "Tales", "Heráclito", "Anaximandro"],
		correctAnswer: 1, // Index of "Tales"
		isAnswered: false,
	},
	{
		question: "Qual era o princípio principal da escola Heraclitiana?",
		options: [
			"Tudo é feito de átomos",
			"A realidade é um ser imutável",
			"Tudo está em constante mudança",
			"Os números organizam o universo",
		],
		correctAnswer: 2, // Index of "Tudo está em constante mudança"
		isAnswered: false,
	},
	{
		question: "De acordo com a Teoria das Formas de Platão, o mundo físico é:",
		options: [
			"A única realidade que existe",
			"Um reflexo imperfeito do mundo das Formas",
			"Feito inteiramente de água",
			"Composto de átomos indivisíveis",
		],
		correctAnswer: 1, // Index of "Um reflexo imperfeito..."
		isAnswered: false,
	},
	{
		question: "O que a teoria das 'Quatro Causas' de Aristóteles explicava?",
		options: [
			"Os quatro elementos da natureza",
			"As quatro estações",
			"As quatro virtudes cardeais",
			"Os quatro aspectos que explicam a existência de tudo",
		],
		correctAnswer: 3, // Index of "Os quatro aspectos..."
		isAnswered: false,
	},
	{
		question: "Qual foi a principal contribuição de Leucipo e Demócrito?",
		options: [
			"A teoria dos átomos",
			"A teoria das Formas",
			"O conceito de apeiron",
			"A justa medida",
		],
		correctAnswer: 0, // Index of "A teoria dos átomos"
		isAnswered: false,
	},
	{
		question:
			"Qual era o conceito de Anaximandro sobre o princípio primordial da realidade?",
		options: ["Água", "Ar", "O apeiron (ilimitado)", "Fogo"],
		correctAnswer: 2, // Index of "O apeiron"
		isAnswered: false,
	},
	{
		question: "Qual foi a significativa descoberta astronômica de Anaxímenes?",
		options: [
			"A Terra é redonda",
			"A luz da lua é reflexo do sol",
			"Os planetas orbitam o sol",
			"As estrelas são sóis distantes",
		],
		correctAnswer: 1, // Index of "A luz da lua é reflexo do sol"
		isAnswered: false,
	},
	{
		question:
			"Qual era a principal crença da Escola Eleática sobre a realidade?",
		options: [
			"A realidade é feita de átomos",
			"A realidade está em constante mudança",
			"A realidade é feita de números",
			"A realidade é um ser único e imutável",
		],
		correctAnswer: 3, // Index of "A realidade é um ser único e imutável"
		isAnswered: false,
	},
	{
		question: "Qual era a ideia central da Escola Pitagórica sobre o universo?",
		options: [
			"O universo é feito de água",
			"Os números organizam o universo",
			"O universo está em constante mudança",
			"O universo é feito de átomos",
		],
		correctAnswer: 1, // Index of "Os números organizam o universo"
		isAnswered: false,
	},
	{
		question: "Qual era o famoso princípio de Sócrates sobre a sabedoria?",
		options: [
			"Conhecimento é poder",
			"A sabedoria vem dos livros",
			"Conhece-te a ti mesmo",
			"O aprendizado nunca termina",
		],
		correctAnswer: 2, // Index of "Conhece-te a ti mesmo"
		isAnswered: false,
	},
	{
		question: "O que é a 'Justa Medida' de Aristóteles?",
		options: [
			"Uma fórmula matemática",
			"Um tipo de argumento lógico",
			"A virtude como meio-termo entre extremos",
			"Uma medida de objetos físicos",
		],
		correctAnswer: 2, // Index of "A virtude como meio-termo..."
		isAnswered: false,
	},
	{
		question: "Qual era a concepção de Xenócrates sobre unidade e dualidade?",
		options: [
			"São conceitos matemáticos",
			"Unidade como deidade masculina no céu, dualidade como mãe dos deuses",
			"São forças físicas",
			"São tipos de argumentos",
		],
		correctAnswer: 1, // Index of "Unidade como deidade masculina..."
		isAnswered: false,
	},
	{
		question: "Segundo Anaxágoras, o que é homeomeria?",
		options: [
			"Um tipo de governo",
			"Um teorema matemático",
			"As menores partes da matéria compartilham propriedades com suas substâncias",
			"Um método de ensino",
		],
		correctAnswer: 2, // Index of "As menores partes da matéria..."
		isAnswered: false,
	},
	{
		question: "Qual era a visão de Espeusipo sobre a arte?",
		options: [
			"A arte é puramente emocional",
			"A arte é fundamentada na razão",
			"A arte é inspiração divina",
			"A arte é sem sentido",
		],
		correctAnswer: 1, // Index of "A arte é fundamentada na razão"
		isAnswered: false,
	},
	{
		question: "Qual era o foco principal da Escola Peripatética?",
		options: [
			"Matemática pura",
			"Teoria política",
			"Ciência natural, lógica e ética através da observação empírica",
			"Estudos religiosos",
		],
		correctAnswer: 2, // Index of "Ciência natural, lógica e ética..."
		isAnswered: false,
	},
];

export { quizzes };
