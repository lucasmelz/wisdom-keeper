import type { Quiz } from "../../types/types";

const quizzes: Quiz[] = [
	{
		question:
			"Which philosopher argued that water was the fundamental principle of all things?",
		options: ["Anaximenes", "Thales", "Heraclitus", "Anaximander"],
		correctAnswer: 1, // Index of "Thales"
		isAnswered: false,
	},
	{
		question: "What was the main principle of the Heraclitean school?",
		options: [
			"Everything is made of atoms",
			"Reality is one unchanging being",
			"Everything is in constant flux",
			"Numbers organize the universe",
		],
		correctAnswer: 2, // Index of "Everything is in constant flux"
		isAnswered: false,
	},
	{
		question: "According to Plato's Theory of Forms, the physical world is:",
		options: [
			"The only reality that exists",
			"An imperfect reflection of the world of Forms",
			"Made entirely of water",
			"Composed of indivisible atoms",
		],
		correctAnswer: 1, // Index of "An imperfect reflection..."
		isAnswered: false,
	},
	{
		question: "What did Aristotle's 'Four Causes' theory explain?",
		options: [
			"The four elements of nature",
			"The four seasons",
			"The four cardinal virtues",
			"The four aspects that explain everything's existence",
		],
		correctAnswer: 3, // Index of "The four aspects..."
		isAnswered: false,
	},
	{
		question: "What was the main contribution of Leucippus and Democritus?",
		options: [
			"The theory of atoms",
			"The theory of Forms",
			"The concept of apeiron",
			"The golden mean",
		],
		correctAnswer: 0, // Index of "The theory of atoms"
		isAnswered: false,
	},
	{
		question:
			"What was Anaximander's concept of the primordial principle of reality?",
		options: ["Water", "Air", "The apeiron (unlimited)", "Fire"],
		correctAnswer: 2, // Index of "The apeiron"
		isAnswered: false,
	},
	{
		question: "What was Anaximenes' significant astronomical discovery?",
		options: [
			"The Earth is round",
			"The moonlight is reflected sunlight",
			"The planets orbit the sun",
			"The stars are distant suns",
		],
		correctAnswer: 1, // Index of "The moonlight is reflected sunlight"
		isAnswered: false,
	},
	{
		question: "What was the main belief of the Eleatic School about reality?",
		options: [
			"Reality is made of atoms",
			"Reality is constantly changing",
			"Reality is made of numbers",
			"Reality is one unchanging being",
		],
		correctAnswer: 3, // Index of "Reality is one unchanging being"
		isAnswered: false,
	},
	{
		question:
			"What was the central idea of the Pythagorean School about the universe?",
		options: [
			"The universe is made of water",
			"Numbers organize the universe",
			"The universe is constantly changing",
			"The universe is made of atoms",
		],
		correctAnswer: 1, // Index of "Numbers organize the universe"
		isAnswered: false,
	},
	{
		question: "What was Socrates' famous principle about wisdom?",
		options: [
			"Knowledge is power",
			"Wisdom comes from books",
			"Know thyself",
			"Learning never ends",
		],
		correctAnswer: 2, // Index of "Know thyself"
		isAnswered: false,
	},
	{
		question: "What is Aristotle's 'Golden Mean'?",
		options: [
			"A mathematical formula",
			"A type of logical argument",
			"Virtue as the middle ground between extremes",
			"A measurement of physical objects",
		],
		correctAnswer: 2, // Index of "Virtue as the middle ground..."
		isAnswered: false,
	},
	{
		question: "What was Xenocrates' conception of unity and duality?",
		options: [
			"They are mathematical concepts",
			"Unity as male deity in heaven, duality as female mother of gods",
			"They are physical forces",
			"They are types of arguments",
		],
		correctAnswer: 1, // Index of "Unity as male deity..."
		isAnswered: false,
	},
	{
		question: "According to Anaxagoras, what is homoeomeria?",
		options: [
			"A type of government",
			"A mathematical theorem",
			"Matter's smallest parts share properties with their substances",
			"A method of teaching",
		],
		correctAnswer: 2, // Index of "Matter's smallest parts..."
		isAnswered: false,
	},
	{
		question: "What was Speusippus' view on art?",
		options: [
			"Art is purely emotional",
			"Art is founded on reason",
			"Art is divine inspiration",
			"Art is meaningless",
		],
		correctAnswer: 1, // Index of "Art is founded on reason"
		isAnswered: false,
	},
	{
		question: "What was the main focus of the Peripatetic School?",
		options: [
			"Pure mathematics",
			"Political theory",
			"Natural science, logic, and ethics through empirical observation",
			"Religious studies",
		],
		correctAnswer: 2, // Index of "Natural science, logic, and ethics..."
		isAnswered: false,
	},
];

export { quizzes };
