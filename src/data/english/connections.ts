import { Vector3 } from "three";
import type { Connection } from "../../types/types";

const connections: Connection[] = [
	{
		cards: ["Socrates", "Socratic School"],
		points: [new Vector3(0, 0.7, 0), new Vector3(0, 0.7, 10)],
		isActive: false,
	},
	{
		cards: ["Socrates", "Socratic Method"],
		points: [new Vector3(0, 0.7, -10), new Vector3(0, 0.7, 0)],
		isActive: false,
	},
	{
		cards: ["Socrates", "Know Thyself"],
		points: [
			new Vector3(-1.5, 0.7, 0),
			new Vector3(-1.5, 0.7, -4.05),
			new Vector3(-8.7, 0.7, -4.05),
			new Vector3(-8.7, 0.7, -8),
		],
		isActive: false,
	},
	{
		cards: ["Socrates", "Virtue is Knowledge"],
		points: [
			new Vector3(1.5, 0.7, 0),
			new Vector3(1.5, 0.7, -4.05),
			new Vector3(8.7, 0.7, -4.05),
			new Vector3(8.7, 0.7, -8),
		],
		isActive: false,
	},
	{
		cards: ["Platonic School", "Plato"],
		points: [new Vector3(0, 0.7, -25), new Vector3(0, 0.7, -35)],
		isActive: false,
	},
	{
		cards: ["Platonic School", "Speusippus"],
		points: [
			new Vector3(-1.5, 0.7, -22),
			new Vector3(-1.5, 0.7, -29.9),
			new Vector3(-13.15, 0.7, -29.9),
			new Vector3(-13.15, 0.7, -31.9),
		],
		isActive: false,
	},
	{
		cards: ["Platonic School", "Xenocrates"],
		points: [
			new Vector3(1.5, 0.7, -22),
			new Vector3(1.5, 0.7, -29.9),
			new Vector3(13.15, 0.7, -29.9),
			new Vector3(13.15, 0.7, -31.9),
		],
		isActive: false,
	},
	{
		cards: ["Plato", "Theory of Forms"],
		points: [
			new Vector3(-1.5, 0.7, -35),
			new Vector3(-1.5, 0.7, -42.1),
			new Vector3(-4.4, 0.7, -42.1),
			new Vector3(-4.4, 0.7, -45.1),
		],
		isActive: false,
	},
	{
		cards: ["Plato", "Allegory of the Cave"],
		points: [
			new Vector3(1.5, 0.7, -35),
			new Vector3(1.5, 0.7, -42.1),
			new Vector3(4.4, 0.7, -42.1),
			new Vector3(4.4, 0.7, -45.1),
		],
		isActive: false,
	},
	{
		cards: ["Xenocrates", "Unity and Duality"],
		points: [new Vector3(13.15, 0.7, -35), new Vector3(13.15, 0.7, -45.1)],
		isActive: false,
	},
	{
		cards: ["Speusippus", "Art is founded on reason"],
		points: [new Vector3(-13.15, 0.7, -35), new Vector3(-13.15, 0.7, -45.1)],
		isActive: false,
	},
	{
		cards: ["Peripatetic School", "Aristotle"],
		points: [new Vector3(0, 0.7, -65), new Vector3(0, 0.7, -75)],
		isActive: false,
	},
	{
		cards: ["Aristotle", "Four Causes"],
		points: [new Vector3(0, 0.7, -75), new Vector3(0, 0.7, -85)],
		isActive: false,
	},
	{
		cards: ["Aristotle", "Golden Mean"],
		points: [
			new Vector3(1.5, 0.7, -78),
			new Vector3(1.5, 0.7, -80),
			new Vector3(7.8, 0.7, -80),
			new Vector3(7.8, 0.7, -83),
		],
		isActive: false,
	},
	{
		cards: ["Theophrastus", "Golden Mean"],
		points: [
			new Vector3(12, 0.7, -78),
			new Vector3(12, 0.7, -80),
			new Vector3(9.5, 0.7, -80),
			new Vector3(9.5, 0.7, -85),
		],
		isActive: false,
	},
	{
		cards: ["Aristotle", "Categories of Being"],
		points: [
			new Vector3(-1.5, 0.7, -78),
			new Vector3(-1.5, 0.7, -80),
			new Vector3(-8.5, 0.7, -80),
			new Vector3(-8.5, 0.7, -83),
		],
		isActive: false,
	},
	{
		cards: ["Peripatetic School", "Strato of Lampsacus"],
		points: [
			new Vector3(-1.5, 0.7, -62),
			new Vector3(-1.5, 0.7, -67.9),
			new Vector3(-12, 0.7, -67.9),
			new Vector3(-12, 0.7, -69.9),
		],
		isActive: false,
	},
	{
		cards: ["Peripatetic School", "Theophrastus"],
		points: [
			new Vector3(1.5, 0.7, -62),
			new Vector3(1.5, 0.7, -67.9),
			new Vector3(12, 0.7, -67.9),
			new Vector3(12, 0.7, -69.9),
		],
		isActive: false,
	},
	{
		cards: ["Eleatic School", "Melissus of Samos"],
		points: [
			new Vector3(-23.9, 0.7, 34),
			new Vector3(-23.9, 0.7, 31.95),
			new Vector3(-31.2, 0.7, 31.95),
			new Vector3(-31.2, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Eleatic School", "Zeno of Elea"],
		points: [
			new Vector3(-20.9, 0.7, 34),
			new Vector3(-20.9, 0.7, 31.95),
			new Vector3(-13.6, 0.7, 31.95),
			new Vector3(-13.6, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Eleatic School", "Parmenides of Elea"],
		points: [new Vector3(-22.4, 0.7, 33), new Vector3(-22.4, 0.7, 29)],
		isActive: false,
	},
	{
		cards: ["Parmenides of Elea", "Being is One"],
		points: [new Vector3(-22.4, 0.7, 23), new Vector3(-22.4, 0.7, 19)],
		isActive: false,
	},
	{
		cards: ["Zeno of Elea", "Being is One"],
		points: [
			new Vector3(-13.6, 0.7, 21),
			new Vector3(-13.6, 0.7, 20.1),
			new Vector3(-20.9, 0.7, 20.1),
			new Vector3(-20.9, 0.7, 18),
		],
		isActive: false,
	},
	{
		cards: ["Melissus of Samos", "Being is One"],
		points: [
			new Vector3(-31.2, 0.7, 21),
			new Vector3(-31.2, 0.7, 20.1),
			new Vector3(-23.9, 0.7, 20.1),
			new Vector3(-23.9, 0.7, 18),
		],
		isActive: false,
	},
	{
		cards: ["Pythagorean School", "Pythagoras"],
		points: [new Vector3(-34.3, 0.7, 56), new Vector3(-34.3, 0.7, 60)],
		isActive: false,
	},
	{
		cards: ["Pythagorean School", "Philolaus"],
		points: [
			new Vector3(-35.7, 0.7, 60),
			new Vector3(-35.7, 0.7, 58.1),
			new Vector3(-42.8, 0.7, 58.1),
			new Vector3(-42.8, 0.7, 56.2),
		],
		isActive: false,
	},
	{
		cards: ["Pythagoras", "The Numbers"],
		points: [new Vector3(-34.3, 0.7, 50), new Vector3(-34.3, 0.7, 42)],
		isActive: false,
	},
	{
		cards: ["Philolaus", "The Numbers"],
		points: [
			new Vector3(-42.8, 0.7, 50),
			new Vector3(-42.8, 0.7, 46),
			new Vector3(-35.7, 0.7, 46),
			new Vector3(-35.7, 0.7, 44),
		],
		isActive: false,
	},
	{
		cards: ["Heraclitean School", "Heraclitus"],
		points: [new Vector3(34.3, 0.7, 56), new Vector3(34.3, 0.7, 60)],
		isActive: false,
	},
	{
		cards: ["Heraclitean School", "Cratylus"],
		points: [
			new Vector3(35.7, 0.7, 60),
			new Vector3(35.7, 0.7, 58.1),
			new Vector3(42.8, 0.7, 58.1),
			new Vector3(42.8, 0.7, 56.2),
		],
		isActive: false,
	},
	{
		cards: ["Heraclitus", "Fire as symbol of change"],
		points: [new Vector3(34.3, 0.7, 50), new Vector3(34.3, 0.7, 42)],
		isActive: false,
	},
	{
		cards: ["Cratylus", "Fire as symbol of change"],
		points: [
			new Vector3(42.8, 0.7, 50),
			new Vector3(42.8, 0.7, 46),
			new Vector3(35.7, 0.7, 46),
			new Vector3(35.7, 0.7, 44),
		],
		isActive: false,
	},
	{
		cards: ["Pluralist School", "Anaxagoras"],
		points: [
			new Vector3(23.9, 0.7, 34),
			new Vector3(23.9, 0.7, 31.95),
			new Vector3(31.2, 0.7, 31.95),
			new Vector3(31.2, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Pluralist School", "Democritus"],
		points: [
			new Vector3(20.9, 0.7, 34),
			new Vector3(20.9, 0.7, 31.95),
			new Vector3(13.6, 0.7, 31.95),
			new Vector3(13.6, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Pluralist School", "Leucippus"],
		points: [new Vector3(22.4, 0.7, 33), new Vector3(22.4, 0.7, 29)],
		isActive: false,
	},
	{
		cards: ["Leucippus", "The Atom"],
		points: [
			new Vector3(22.4, 0.7, 21),
			new Vector3(22.4, 0.7, 20),
			new Vector3(19.01, 0.7, 20),
			new Vector3(19.01, 0.7, 19),
		],
		isActive: false,
	},
	{
		cards: ["Democritus", "The Atom"],
		points: [
			new Vector3(13.6, 0.7, 21),
			new Vector3(13.6, 0.7, 20),
			new Vector3(17.15, 0.7, 20),
			new Vector3(17.15, 0.7, 19),
		],
		isActive: false,
	},
	{
		cards: ["Anaxagoras", "Homoeomeria"],
		points: [new Vector3(31.2, 0.7, 21), new Vector3(31.2, 0.7, 19)],
		isActive: false,
	},
	{
		cards: ["Ionian School", "Thales of Miletus"],
		points: [new Vector3(0, 0.7, 65), new Vector3(0, 0.7, 75)],
		isActive: false,
	},
	{
		cards: ["Ionian School", "Anaximander of Miletus"],
		points: [
			new Vector3(-1.5, 0.7, 71),
			new Vector3(-1.5, 0.7, 70.1),
			new Vector3(-18.15, 0.7, 70.1),
			new Vector3(-18.15, 0.7, 69.1),
		],
		isActive: false,
	},
	{
		cards: ["Ionian School", "Anaximenes of Miletus"],
		points: [
			new Vector3(1.5, 0.7, 71),
			new Vector3(1.5, 0.7, 70.1),
			new Vector3(18.15, 0.7, 70.1),
			new Vector3(18.15, 0.7, 69.1),
		],
		isActive: false,
	},
	{
		cards: ["Anaximander of Miletus", "The first Western cartographer"],
		points: [
			new Vector3(-19, 0.7, 60),
			new Vector3(-19, 0.7, 58),
			new Vector3(-22.5, 0.7, 58),
			new Vector3(-22.5, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaximander of Miletus", "The unlimited (apeiron)"],
		points: [
			new Vector3(-17.2, 0.7, 60),
			new Vector3(-17.2, 0.7, 58),
			new Vector3(-13.7, 0.7, 58),
			new Vector3(-13.7, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaximenes of Miletus", "The discovery of Anaximenes"],
		points: [
			new Vector3(19, 0.7, 60),
			new Vector3(19, 0.7, 58),
			new Vector3(22.5, 0.7, 58),
			new Vector3(22.5, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaximenes of Miletus", "The Air"],
		points: [
			new Vector3(17.2, 0.7, 60),
			new Vector3(17.2, 0.7, 58),
			new Vector3(13.7, 0.7, 58),
			new Vector3(13.7, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Thales of Miletus", "Thales's Theorem"],
		points: [
			new Vector3(-0.85, 0.7, 60),
			new Vector3(-0.85, 0.7, 58),
			new Vector3(-4.35, 0.7, 58),
			new Vector3(-4.35, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Thales of Miletus", "Water as the Primordial Principle"],
		points: [
			new Vector3(0.85, 0.7, 60),
			new Vector3(0.85, 0.7, 58),
			new Vector3(4.35, 0.7, 58),
			new Vector3(4.35, 0.7, 56),
		],
		isActive: false,
	},
];

export { connections };
