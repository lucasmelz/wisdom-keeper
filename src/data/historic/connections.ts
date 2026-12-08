import type { HistoricConnection } from "./types";

const connections: HistoricConnection[] = [
	{
		cards: ["socrates", "socratic-school"],
		points: [
			[0, 0.7, 0],
			[0, 0.7, 10],
		],
	},
	{
		cards: ["socrates", "socratic-method"],
		points: [
			[0, 0.7, -10],
			[0, 0.7, 0],
		],
	},
	{
		cards: ["socrates", "know-thyself"],
		points: [
			[-1.5, 0.7, 0],
			[-1.5, 0.7, -4.05],
			[-8.7, 0.7, -4.05],
			[-8.7, 0.7, -8],
		],
	},
	{
		cards: ["socrates", "virtue-is-knowledge"],
		points: [
			[1.5, 0.7, 0],
			[1.5, 0.7, -4.05],
			[8.7, 0.7, -4.05],
			[8.7, 0.7, -8],
		],
	},
	{
		cards: ["platonic-school", "plato"],
		points: [
			[0, 0.7, -25],
			[0, 0.7, -35],
		],
	},
	{
		cards: ["platonic-school", "speusippus"],
		points: [
			[-1.5, 0.7, -22],
			[-1.5, 0.7, -29.9],
			[-13.15, 0.7, -29.9],
			[-13.15, 0.7, -31.9],
		],
	},
	{
		cards: ["platonic-school", "xenocrates"],
		points: [
			[1.5, 0.7, -22],
			[1.5, 0.7, -29.9],
			[13.15, 0.7, -29.9],
			[13.15, 0.7, -31.9],
		],
	},
	{
		cards: ["plato", "theory-of-forms"],
		points: [
			[-1.5, 0.7, -35],
			[-1.5, 0.7, -42.1],
			[-4.4, 0.7, -42.1],
			[-4.4, 0.7, -45.1],
		],
	},
	{
		cards: ["plato", "allegory-of-the-cave"],
		points: [
			[1.5, 0.7, -35],
			[1.5, 0.7, -42.1],
			[4.4, 0.7, -42.1],
			[4.4, 0.7, -45.1],
		],
	},
	{
		cards: ["xenocrates", "unity-and-duality"],
		points: [
			[13.15, 0.7, -35],
			[13.15, 0.7, -45.1],
		],
	},
	{
		cards: ["speusippus", "art-is-founded-on-reason"],
		points: [
			[-13.15, 0.7, -35],
			[-13.15, 0.7, -45.1],
		],
	},
	{
		cards: ["peripatetic-school", "aristotle"],
		points: [
			[0, 0.7, -65],
			[0, 0.7, -75],
		],
	},
	{
		cards: ["aristotle", "four-causes"],
		points: [
			[0, 0.7, -75],
			[0, 0.7, -85],
		],
	},
	{
		cards: ["aristotle", "golden-mean"],
		points: [
			[1.5, 0.7, -78],
			[1.5, 0.7, -80],
			[7.8, 0.7, -80],
			[7.8, 0.7, -83],
		],
	},
	{
		cards: ["theophrastus", "golden-mean"],
		points: [
			[12, 0.7, -78],
			[12, 0.7, -80],
			[9.5, 0.7, -80],
			[9.5, 0.7, -85],
		],
	},
	{
		cards: ["aristotle", "categories-of-being"],
		points: [
			[-1.5, 0.7, -78],
			[-1.5, 0.7, -80],
			[-8.5, 0.7, -80],
			[-8.5, 0.7, -83],
		],
	},
	{
		cards: ["peripatetic-school", "strato"],
		points: [
			[-1.5, 0.7, -62],
			[-1.5, 0.7, -67.9],
			[-12, 0.7, -67.9],
			[-12, 0.7, -69.9],
		],
	},
	{
		cards: ["peripatetic-school", "theophrastus"],
		points: [
			[1.5, 0.7, -62],
			[1.5, 0.7, -67.9],
			[12, 0.7, -67.9],
			[12, 0.7, -69.9],
		],
	},
	{
		cards: ["eleatic-school", "melissus"],
		points: [
			[-23.9, 0.7, 34],
			[-23.9, 0.7, 31.95],
			[-31.2, 0.7, 31.95],
			[-31.2, 0.7, 29],
		],
	},
	{
		cards: ["eleatic-school", "zeno"],
		points: [
			[-20.9, 0.7, 34],
			[-20.9, 0.7, 31.95],
			[-13.6, 0.7, 31.95],
			[-13.6, 0.7, 29],
		],
	},
	{
		cards: ["eleatic-school", "parmenides"],
		points: [
			[-22.4, 0.7, 33],
			[-22.4, 0.7, 29],
		],
	},
	{
		cards: ["parmenides", "being-is-one"],
		points: [
			[-22.4, 0.7, 23],
			[-22.4, 0.7, 19],
		],
	},
	{
		cards: ["zeno", "being-is-one"],
		points: [
			[-13.6, 0.7, 21],
			[-13.6, 0.7, 20.1],
			[-20.9, 0.7, 20.1],
			[-20.9, 0.7, 18],
		],
	},
	{
		cards: ["melissus", "being-is-one"],
		points: [
			[-31.2, 0.7, 21],
			[-31.2, 0.7, 20.1],
			[-23.9, 0.7, 20.1],
			[-23.9, 0.7, 18],
		],
	},
	{
		cards: ["pythagorean-school", "pythagoras"],
		points: [
			[-34.3, 0.7, 56],
			[-34.3, 0.7, 60],
		],
	},
	{
		cards: ["pythagorean-school", "philolaus"],
		points: [
			[-35.7, 0.7, 60],
			[-35.7, 0.7, 58.1],
			[-42.8, 0.7, 58.1],
			[-42.8, 0.7, 56.2],
		],
	},
	{
		cards: ["pythagoras", "numbers"],
		points: [
			[-34.3, 0.7, 50],
			[-34.3, 0.7, 42],
		],
	},
	{
		cards: ["philolaus", "numbers"],
		points: [
			[-42.8, 0.7, 50],
			[-42.8, 0.7, 46],
			[-35.7, 0.7, 46],
			[-35.7, 0.7, 44],
		],
	},
	{
		cards: ["heraclitean-school", "heraclitus"],
		points: [
			[34.3, 0.7, 56],
			[34.3, 0.7, 60],
		],
	},
	{
		cards: ["heraclitean-school", "cratylus"],
		points: [
			[35.7, 0.7, 60],
			[35.7, 0.7, 58.1],
			[42.8, 0.7, 58.1],
			[42.8, 0.7, 56.2],
		],
	},
	{
		cards: ["heraclitus", "fire-as-symbol-of-change"],
		points: [
			[34.3, 0.7, 50],
			[34.3, 0.7, 42],
		],
	},
	{
		cards: ["cratylus", "fire-as-symbol-of-change"],
		points: [
			[42.8, 0.7, 50],
			[42.8, 0.7, 46],
			[35.7, 0.7, 46],
			[35.7, 0.7, 44],
		],
	},
	{
		cards: ["pluralist-school", "anaxagoras"],
		points: [
			[23.9, 0.7, 34],
			[23.9, 0.7, 31.95],
			[31.2, 0.7, 31.95],
			[31.2, 0.7, 29],
		],
	},
	{
		cards: ["pluralist-school", "democritus"],
		points: [
			[20.9, 0.7, 34],
			[20.9, 0.7, 31.95],
			[13.6, 0.7, 31.95],
			[13.6, 0.7, 29],
		],
	},
	{
		cards: ["pluralist-school", "leucippus"],
		points: [
			[22.4, 0.7, 33],
			[22.4, 0.7, 29],
		],
	},
	{
		cards: ["leucippus", "atom"],
		points: [
			[22.4, 0.7, 21],
			[22.4, 0.7, 20],
			[19.01, 0.7, 20],
			[19.01, 0.7, 19],
		],
	},
	{
		cards: ["democritus", "atom"],
		points: [
			[13.6, 0.7, 21],
			[13.6, 0.7, 20],
			[17.15, 0.7, 20],
			[17.15, 0.7, 19],
		],
	},
	{
		cards: ["anaxagoras", "homoeomeria"],
		points: [
			[31.2, 0.7, 21],
			[31.2, 0.7, 19],
		],
	},
	{
		cards: ["ionian-school", "thales"],
		points: [
			[0, 0.7, 65],
			[0, 0.7, 75],
		],
	},
	{
		cards: ["ionian-school", "anaximander"],
		points: [
			[-1.5, 0.7, 71],
			[-1.5, 0.7, 70.1],
			[-18.15, 0.7, 70.1],
			[-18.15, 0.7, 69.1],
		],
	},
	{
		cards: ["ionian-school", "anaximenes"],
		points: [
			[1.5, 0.7, 71],
			[1.5, 0.7, 70.1],
			[18.15, 0.7, 70.1],
			[18.15, 0.7, 69.1],
		],
	},
	{
		cards: ["anaximander", "first-western-cartographer"],
		points: [
			[-19, 0.7, 60],
			[-19, 0.7, 58],
			[-22.5, 0.7, 58],
			[-22.5, 0.7, 56],
		],
	},
	{
		cards: ["anaximander", "apeiron"],
		points: [
			[-17.2, 0.7, 60],
			[-17.2, 0.7, 58],
			[-13.7, 0.7, 58],
			[-13.7, 0.7, 56],
		],
	},
	{
		cards: ["anaximenes", "discovery-of-anaximenes"],
		points: [
			[19, 0.7, 60],
			[19, 0.7, 58],
			[22.5, 0.7, 58],
			[22.5, 0.7, 56],
		],
	},
	{
		cards: ["anaximenes", "air"],
		points: [
			[17.2, 0.7, 60],
			[17.2, 0.7, 58],
			[13.7, 0.7, 58],
			[13.7, 0.7, 56],
		],
	},
	{
		cards: ["thales", "thales-theorem"],
		points: [
			[-0.85, 0.7, 60],
			[-0.85, 0.7, 58],
			[-4.35, 0.7, 58],
			[-4.35, 0.7, 56],
		],
	},
	{
		cards: ["thales", "water-as-primordial-principle"],
		points: [
			[0.85, 0.7, 60],
			[0.85, 0.7, 58],
			[4.35, 0.7, 58],
			[4.35, 0.7, 56],
		],
	},
];

export { connections };
