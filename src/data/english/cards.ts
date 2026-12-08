import type { Idea, Philosopher, School } from "../../types/types";

const philosophers: Philosopher[] = [
	{
		name: "Socrates",
		description:
			"Known for his method of questioning to expose the limitations of knowledge. He emphasized the importance of self-knowledge.",
		school: "Socratic School",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		image: "/assets/figures/philosophers/socrates.jpeg",
	},
	{
		name: "Plato",
		description:
			"Student of Socrates and teacher of Aristotle, his writings on justice, beauty, and knowledge shaped Western philosophy.",
		image: "/assets/figures/philosophers/plato.jpg",
		school: "Platonic School",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Speusippus",
		description:
			"Speusippus furthered Plato's threefold division of philosophy into Dialectics, Ethics, and Physics.",
		image: "/assets/figures/philosophers/speusippus.jpg",
		school: "Platonic School",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Xenocrates",
		description:
			"Xenocrates merged Platonic philosophy with mathematics, arguing that mathematical objects and Ideas are identical.",
		image: "/assets/figures/philosophers/xenocrates.jpg",
		school: "Platonic School",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Aristotle",
		description:
			"Aristotle wrote vastly about logic, metaphysics, ethics, and natural science. He emphasized empirical observation and practical wisdom.",
		image: "/assets/figures/philosophers/aristotle.jpg",
		school: "Peripatetic School",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
	{
		name: "Anaximenes of Miletus",
		description:
			"Anaximenes argued that air is the basic element of the universe from which all things are created.",
		image: "/assets/figures/philosophers/anaximenes.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Ionian School",
	},
	{
		name: "Anaximander of Miletus",
		description:
			"For Anaximander, the primordial principle of reality is an endless, unlimited mass (apeiron), subject to neither old age nor decay.",
		image: "/assets/figures/philosophers/anaximander.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Ionian School",
	},
	{
		name: "Thales of Miletus",
		description:
			"Considered the first western philosopher, Thales was also an engineer and mathematician. He argued water was the origin of everything.",
		image: "/assets/figures/philosophers/thales.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Ionian School",
	},
	{
		name: "Parmenides of Elea",
		description:
			"The first to write a text in the form of a philosophical proof. For Parmenides, all reality is one.",
		image: "/assets/figures/philosophers/parmenides.png",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Eleatic School",
	},
	{
		name: "Melissus of Samos",
		description:
			"Melissus argued that reality is a single, infinite whole that cannot be created, destroyed, divided, or changed.",
		image: "/assets/figures/philosophers/melissus.jpg",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Eleatic School",
	},
	{
		name: "Zeno of Elea",
		description:
			"Zeno created paradoxes to argue against the possibility of space, time, and motion. His conclusion: reality is a single entity.",
		image: "/assets/figures/philosophers/zeno.png",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Eleatic School",
	},
	{
		name: "Philolaus",
		description:
			"Philolaus argued that the ideas of limit and the unlimited are at the foundation of reality.",
		image: "/assets/figures/philosophers/philolaus.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		school: "Pythagorean School",
	},
	{
		name: "Pythagoras",
		description:
			"Pythagoras made huge discoveries in mathematics and he created the theory of musical intervals.",
		image: "/assets/figures/philosophers/pythagoras.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		school: "Pythagorean School",
	},
	{
		name: "Leucippus",
		description:
			"Leucippus proposed that everything consists of indivisible atoms separated by empty space.",
		image: "/assets/figures/philosophers/leucippus.jpg",
		school: "Pluralist School",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Democritus",
		description:
			"Democritus was interested in many subjects and wrote about ethics, mathematics, music, and cosmology.",
		image: "/assets/figures/philosophers/democritus.jpg",
		school: "Pluralist School",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Anaxagoras",
		description:
			"Anaxagoras believed atoms must have the same properties as their resulting substances, like wetness in water or hardness in iron.",
		image: "/assets/figures/philosophers/anaxagoras.jpg",
		school: "Pluralist School",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Heraclitus",
		description:
			'For Heraclitus, the reason and structure of reality is a constant flux, always "becoming" but never "being".',
		image: "/assets/figures/philosophers/heraclitus.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		school: "Heraclitean School",
	},
	{
		name: "Cratylus",
		description:
			"For Cratylus, reality is utterly particular (one individual event, one moment of time, one individual thing after another).",
		image: "/assets/figures/philosophers/cratylus.jpeg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		school: "Heraclitean School",
	},
	{
		name: "Theophrastus",
		description:
			"Succeeded Aristotle as head of the Peripatetic school. Known for systematic study of botany and expansion of ethical theory.",
		image: "/assets/figures/philosophers/theophrastus.jpg",
		school: "Peripatetic School",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
	{
		name: "Strato of Lampsacus",
		description:
			"Known as 'The Physicist', focused on natural science and argued that nature operates by its own forces without divine intervention.",
		image: "/assets/figures/philosophers/strato.jpg",
		school: "Peripatetic School",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
];

const schools: School[] = [
	{
		name: "Ionian School",
		description:
			'Aristotle called them "natural philosophers". One of their major concerns was: what is the origin of the universe?',
		image: "/assets/figures/schools/ionianSchool.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		founder: "Thales of Miletus",
		philosophers: [
			"Thales of Miletus",
			"Anaximander of Miletus",
			"Anaximenes of Miletus",
		],
	},
	{
		name: "Heraclitean School",
		description:
			"The Heraclitean school has as its maxim the idea of a world in perpetual change: panta rei (everything flows).",
		image: "/assets/figures/schools/heracliteanSchool.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		founder: "Heraclitus",
		philosophers: ["Heraclitus", "Cratylus"],
	},
	{
		name: "Eleatic School",
		description:
			"The Eleatics believed the senses cannot provide knowledge about the nature of reality: only pure thought is able to arrive at the truth.",
		image: "/assets/figures/schools/eleaticSchool.jpg",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		founder: "Parmenides of Elea",
		philosophers: ["Parmenides of Elea", "Zeno of Elea", "Melissus of Samos"],
	},
	{
		name: "Pythagorean School",
		description:
			"For the Pythagoreans, there is a harmony that organizes the universe and its revelation is possible through mathematics.",
		image: "/assets/figures/schools/pythagoreanSchool.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		founder: "Pythagoras",
		philosophers: ["Pythagoras", "Philolaus"],
	},
	{
		name: "Pluralist School",
		description:
			"The pluralists believed the universe is made of countless small particles invisible to the senses.",
		image: "/assets/figures/schools/pluralistSchool.jpg",
		founder: "Leucippus",
		philosophers: ["Leucippus", "Democritus", "Anaxagoras"],
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Socratic School",
		description:
			"Emphasized ethical inquiry through questioning and dialogue to discover truth and achieve virtue.",
		fontColor: "white",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		image: "/assets/figures/schools/socraticSchool.jpg",
		founder: "Socrates",
		philosophers: ["Socrates"],
	},
	{
		name: "Platonic School",
		description:
			"The Platonics emphasized the pursuit of truth through dialectic reasoning and the study of Forms as the true reality.",
		image: "/assets/figures/schools/platonicSchool.png",
		founder: "Plato",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Plato", "Speusippus", "Xenocrates"],
	},
	{
		name: "Peripatetic School",
		description:
			"The Aristotelians focused on the natural science, logic, and ethics through empirical observation and rational analysis.",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		image: "/assets/figures/schools/peripatetics.jpg",
		founder: "Aristotle",
		philosophers: ["Aristotle", "Theophrastus", "Strato of Lampsacus"],
	},
];

const ideas: Idea[] = [
	{
		name: "The first Western cartographer",
		description:
			"Anaximander made the first map to be known by the ancient Greeks, representing three continents: Europe, Africa and Asia.",
		image: "/assets/figures/ideas/firstMap.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaximander of Miletus"],
		school: "Ionian School",
	},
	{
		name: "The unlimited (apeiron)",
		description:
			"For Anaximander, the originary principle of reality is an undefined element in which everything is contained in an undifferentiated manner.",
		image: "/assets/figures/ideas/apeiron.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaximander of Miletus"],
		school: "Ionian School",
	},
	{
		name: "Fire as symbol of change",
		description:
			"The fire consumes what is persistent, being a symbol of the constant transformation of reality.",
		image: "/assets/figures/ideas/fire.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		philosophers: ["Heraclitus", "Cratylus"],
		school: "Heraclitean School",
	},
	{
		name: "The discovery of Anaximenes",
		description:
			"Anaximenes, at least in the Western world, was the first to infer that the moonlight is reflected sunlight.",
		image: "/assets/figures/ideas/discoveryAnaximenes.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaximenes of Miletus"],
		school: "Ionian School",
	},
	{
		name: "Thales's Theorem",
		description:
			"If AC is a diameter and B is a point on the diameter's circle, the angle ∠ ABC is a right angle.",
		image: "/assets/figures/ideas/thalesTheorem.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Thales of Miletus"],
		school: "Ionian School",
	},
	{
		name: "Water as the Primordial Principle",
		description:
			"For Thales, all things derive from water in some way. The world floats over water.",
		image: "/assets/figures/ideas/water.jpeg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Thales of Miletus"],
		school: "Ionian School",
	},
	{
		name: "The Numbers",
		description:
			"For the Pythaghoreans the numbers are the organizing principles of the universe.",
		image: "/assets/figures/ideas/theNumber.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		philosophers: ["Pythagoras", "Philolaus"],
		school: "Pythagorean School",
	},
	{
		name: "The Air",
		description:
			"For Anaximenes, air is the origin of the physical world. By rarefaction and condensation air turns into different substances.",
		image: "/assets/figures/ideas/theAir.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaximenes of Miletus"],
		school: "Ionian School",
	},
	{
		name: "Being is One",
		description: "All reality is an indivisible unity, continuous and eternal.",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		image: "/assets/figures/ideas/monism.jpg",
		fontColor: "black",
		school: "Eleatic School",
		philosophers: ["Parmenides of Elea", "Zeno of Elea", "Melissus of Samos"],
	},
	{
		name: "Homoeomeria",
		description:
			"Homoeomeria posits that matter's smallest parts share properties with their substances and contain portions of everything.",
		image: "/assets/figures/ideas/homoeomeria.png",
		philosophers: ["Anaxagoras"],
		school: "Pluralist School",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "The Atom",
		description:
			"For the early atomists, matter is made of indivisible small particles that are combined in empty space.",
		image: "/assets/figures/ideas/atom.png",
		philosophers: ["Democritus", "Leucippus"],
		school: "Pluralist School",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Theory of Forms",
		description:
			"The physical world is an imperfect reflection of the perfect world of Forms, which are the true, eternal, and unchanging reality.",
		image: "/assets/figures/ideas/theoryOfForms.jpeg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Plato"],
		school: "Platonic School",
	},
	{
		name: "Allegory of the Cave",
		description:
			"Humans are like prisoners chained in a cave, seeing only shadows of reality. Philosophy helps us break free to see true reality.",
		image: "/assets/figures/ideas/allegoryOfTheCave.jpeg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Plato"],
		school: "Platonic School",
	},
	{
		name: "Unity and Duality",
		description:
			"Xenocrates conceived unity as the first male deity ruling in heaven, and duality as the female mother of gods governing the changeable world.",
		image: "/assets/figures/ideas/unityAndDuality.jpg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Xenocrates"],
		school: "Platonic School",
	},
	{
		name: "Art is founded on reason",
		description:
			"Artistic skill is founded on the rational perception of objects and the differences between them.",
		image: "/assets/figures/ideas/rational-art.png",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Speusippus"],
		school: "Platonic School",
	},
	{
		name: "Know Thyself",
		description:
			"Wisdom begins with acknowledging one's ignorance and examining one's beliefs.",
		image: "/assets/figures/ideas/knowThyself.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Socrates"],
		school: "Socratic School",
	},
	{
		name: "Socratic Method",
		description:
			"Questioning technique used to examine beliefs and uncover truth through systematic dialogue.",
		image: "/assets/figures/ideas/socraticMethod.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Socrates"],
		school: "Socratic School",
	},
	{
		name: "Virtue is Knowledge",
		description:
			"Moral excellence comes from understanding, and wrongdoing stems from ignorance.",
		image: "/assets/figures/ideas/virtueIsKnowledge.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Socrates"],
		school: "Socratic School",
	},
	{
		name: "Four Causes",
		description:
			"Everything has four causes: material (what it's made of), formal (what defines it), efficient (what created it), and final (its purpose).",
		image: "/assets/figures/ideas/fourcauses.png",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristotle", "Theophrastus"],
		fontColor: "black",
		school: "Peripatetic School",
	},
	{
		name: "Golden Mean",
		description:
			"Virtue lies in the middle ground between extremes of excess and deficiency.",
		image: "/assets/figures/ideas/goldenMean.jpeg",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristotle", "Theophrastus"],
		fontColor: "black",
		school: "Peripatetic School",
	},
	{
		name: "Categories of Being",
		description:
			"Ten fundamental types that classify all existing things, including substance, quantity, and quality.",
		image: "/assets/figures/ideas/tenCategories.jpg",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristotle"],
		fontColor: "black",
		school: "Peripatetic School",
	},
];

export { philosophers, ideas, schools };
