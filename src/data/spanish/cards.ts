import type { Idea, Philosopher, School } from "../../types/types";

const philosophers: Philosopher[] = [
	{
		name: "Sócrates",
		description:
			"Conocido por su método de cuestionamiento para exponer las limitaciones del conocimiento. Enfatizaba la importancia del autoconocimiento.",
		school: "Escuela Socrática",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		image: "/assets/figures/philosophers/socrates.jpeg",
	},
	{
		name: "Platón",
		description:
			"Discípulo de Sócrates y maestro de Aristóteles, sus escritos sobre justicia, belleza y conocimiento moldearon la filosofía occidental.",
		image: "/assets/figures/philosophers/plato.jpg",
		school: "Escuela Platónica",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Espeusipo",
		description:
			"Avanzó la división tripartita de la filosofía de Platón en Dialéctica, Ética y Física.",
		image: "/assets/figures/philosophers/speusippus.jpg",
		school: "Escuela Platónica",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Jenócrates",
		description:
			"Fusionó la filosofía platónica con las matemáticas, argumentando que objetos matemáticos e Ideas son idénticos.",
		image: "/assets/figures/philosophers/xenocrates.jpg",
		school: "Escuela Platónica",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Aristóteles",
		description:
			"Aristóteles escribió extensamente sobre lógica, metafísica, ética y ciencia natural. Enfatizaba la observación empírica y la sabiduría práctica.",
		image: "/assets/figures/philosophers/aristotle.jpg",
		school: "Escuela Peripatética",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
	{
		name: "Anaxímenes de Mileto",
		description:
			"Sostenía que el aire es el elemento básico del universo, del cual se crean todas las cosas.",
		image: "/assets/figures/philosophers/anaximenes.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Escuela Jónica",
	},
	{
		name: "Anaximandro de Mileto",
		description:
			"Para Anaximandro, el principio primordial de la realidad es una masa infinita e ilimitada (apeiron), no sujeta a decadencia.",
		image: "/assets/figures/philosophers/anaximander.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Escuela Jónica",
	},
	{
		name: "Tales de Mileto",
		description:
			"Considerado el primer filósofo occidental, también fue ingeniero y matemático. Sostenía que el agua era el origen de todo.",
		image: "/assets/figures/philosophers/thales.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Escuela Jónica",
	},
	{
		name: "Parménides de Elea",
		description:
			"Primero en escribir textos en forma de prueba filosófica. Para Parménides, toda la realidad es una unidad.",
		image: "/assets/figures/philosophers/parmenides.png",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Escuela Eleática",
	},
	{
		name: "Meliso de Samos",
		description:
			"Argumentaba que la realidad es un todo único e infinito que no puede crearse, destruirse, dividirse ni alterarse.",
		image: "/assets/figures/philosophers/melissus.jpg",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Escuela Eleática",
	},
	{
		name: "Zenón de Elea",
		description:
			"Creó paradojas para argumentar contra la posibilidad del espacio, tiempo y movimiento. Conclusión: la realidad es una entidad única.",
		image: "/assets/figures/philosophers/zeno.png",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Escuela Eleática",
	},
	{
		name: "Filolao",
		description:
			"Sostenía que las ideas de límite e ilimitado son la base de la realidad.",
		image: "/assets/figures/philosophers/philolaus.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		school: "Escuela Pitagórica",
	},
	{
		name: "Pitágoras",
		description:
			"Hizo grandes descubrimientos matemáticos y creó la teoría de los intervalos musicales.",
		image: "/assets/figures/philosophers/pythagoras.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		school: "Escuela Pitagórica",
	},
	{
		name: "Leucipo",
		description:
			"Propuso que todo consiste en átomos indivisibles separados por el vacío.",
		image: "/assets/figures/philosophers/leucippus.jpg",
		school: "Escuela Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Demócrito",
		description:
			"Se interesó en ética, matemáticas, música y cosmología. Expandió la teoría atómica.",
		image: "/assets/figures/philosophers/democritus.jpg",
		school: "Escuela Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Anaxágoras",
		description:
			"Creía que los átomos deben tener propiedades idénticas a sus sustancias resultantes, como humedad en el agua.",
		image: "/assets/figures/philosophers/anaxagoras.jpg",
		school: "Escuela Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Heráclito",
		description:
			"Para Heráclito, la estructura de la realidad es un flujo constante - siempre 'deveniendo', nunca 'siendo'.",
		image: "/assets/figures/philosophers/heraclitus.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		school: "Escuela Heraclitiana",
	},
	{
		name: "Crátilo",
		description:
			"Para Crátilo, la realidad es completamente particular (eventos individuales y momentos únicos en el tiempo).",
		image: "/assets/figures/philosophers/cratylus.jpeg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		school: "Escuela Heraclitiana",
	},
	{
		name: "Teofrasto",
		description:
			"Sucedió a Aristóteles en la Escuela Peripatética. Expandió estudios de botánica y teoría ética.",
		image: "/assets/figures/philosophers/theophrastus.jpg",
		school: "Escuela Peripatética",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
	{
		name: "Estratón de Lámpsaco",
		description:
			"Conocido como 'El Físico', se enfocó en ciencia natural y argumentó que la naturaleza opera por sus propias fuerzas.",
		image: "/assets/figures/philosophers/strato.jpg",
		school: "Escuela Peripatética",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
];

const schools: School[] = [
	{
		name: "Escuela Jónica",
		description:
			"Aristóteles los llamaba 'filósofos naturales'. Su principal cuestión: ¿cuál es el origen del universo?",
		image: "/assets/figures/schools/ionianSchool.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		founder: "Tales de Mileto",
		philosophers: [
			"Tales de Mileto",
			"Anaximandro de Mileto",
			"Anaxímenes de Mileto",
		],
	},
	{
		name: "Escuela Heraclitiana",
		description:
			"Su máxima es la idea de un mundo en cambio perpetuo: panta rei (todo fluye).",
		image: "/assets/figures/schools/heracliteanSchool.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		founder: "Heráclito",
		philosophers: ["Heráclito", "Crátilo"],
	},
	{
		name: "Escuela Eleática",
		description:
			"Creían que los sentidos no revelan la verdadera naturaleza de la realidad - solo el pensamiento puro.",
		image: "/assets/figures/schools/eleaticSchool.jpg",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		founder: "Parménides de Elea",
		philosophers: ["Parménides de Elea", "Zenón de Elea", "Meliso de Samos"],
	},
	{
		name: "Escuela Pitagórica",
		description:
			"Creían en una armonía universal revelable a través de las matemáticas.",
		image: "/assets/figures/schools/pythagoreanSchool.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		founder: "Pitágoras",
		philosophers: ["Pitágoras", "Filolao"],
	},
	{
		name: "Escuela Pluralista",
		description:
			"Creían que el universo está compuesto por innumerables partículas invisibles a los sentidos.",
		image: "/assets/figures/schools/pluralistSchool.jpg",
		founder: "Leucipo",
		philosophers: ["Leucipo", "Demócrito", "Anaxágoras"],
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Escuela Socrática",
		description:
			"Enfatizaba la investigación ética mediante diálogo para descubrir verdades y alcanzar virtud.",
		fontColor: "white",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		image: "/assets/figures/schools/socraticSchool.jpg",
		founder: "Sócrates",
		philosophers: ["Sócrates"],
	},
	{
		name: "Escuela Platónica",
		description:
			"Buscaban la verdad mediante dialéctica y estudio de las Formas como realidad última.",
		image: "/assets/figures/schools/platonicSchool.png",
		founder: "Platón",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Platón", "Espeusipo", "Jenócrates"],
	},
	{
		name: "Escuela Peripatética",
		description:
			"Se enfocaban en ciencia natural, lógica y ética mediante observación empírica y análisis racional.",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		image: "/assets/figures/schools/peripatetics.jpg",
		founder: "Aristóteles",
		philosophers: ["Aristóteles", "Teofrasto", "Estratón de Lámpsaco"],
	},
];

const ideas: Idea[] = [
	{
		name: "El primer cartógrafo occidental",
		description:
			"Anaximandro creó el primer mapa conocido por los antiguos griegos, representando tres continentes: Europa, África y Asia.",
		image: "/assets/figures/ideas/firstMap.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaximandro de Mileto"],
		school: "Escuela Jónica",
	},
	{
		name: "Lo ilimitado (apeiron)",
		description:
			"Para Anaximandro, el principio originario es un elemento indefinido que contiene todo de forma indiferenciada.",
		image: "/assets/figures/ideas/apeiron.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaximandro de Mileto"],
		school: "Escuela Jónica",
	},
	{
		name: "Fuego como símbolo del cambio",
		description:
			"El fuego consume lo persistente, simbolizando la transformación constante de la realidad.",
		image: "/assets/figures/ideas/fire.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		philosophers: ["Heráclito", "Crátilo"],
		school: "Escuela Heraclitiana",
	},
	{
		name: "Descubrimiento de Anaxímenes",
		description:
			"Anaxímenes fue el primero en Occidente en inferir que la luz lunar es reflejo de la solar.",
		image: "/assets/figures/ideas/discoveryAnaximenes.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaxímenes de Mileto"],
		school: "Escuela Jónica",
	},
	{
		name: "Teorema de Tales",
		description:
			"Si AC es un diámetro y B está en la circunferencia, el ángulo ∠ABC es recto.",
		image: "/assets/figures/ideas/thalesTheorem.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Tales de Mileto"],
		school: "Escuela Jónica",
	},
	{
		name: "Agua como Principio Primordial",
		description:
			"Para Tales, todas las cosas derivan del agua. El mundo flota sobre agua.",
		image: "/assets/figures/ideas/water.jpeg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Tales de Mileto"],
		school: "Escuela Jónica",
	},
	{
		name: "Los Números",
		description:
			"Para los pitagóricos, los números son principios organizadores del universo.",
		image: "/assets/figures/ideas/theNumber.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		philosophers: ["Pitágoras", "Filolao"],
		school: "Escuela Pitagórica",
	},
	{
		name: "El Aire",
		description:
			"Para Anaxímenes, el aire origina el mundo físico mediante rarefacción y condensación.",
		image: "/assets/figures/ideas/theAir.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaxímenes de Mileto"],
		school: "Escuela Jónica",
	},
	{
		name: "El Ser es Uno",
		description: "Toda realidad es una unidad indivisible, continua y eterna.",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		image: "/assets/figures/ideas/monism.jpg",
		fontColor: "black",
		school: "Escuela Eleática",
		philosophers: ["Parménides de Elea", "Zenón de Elea", "Meliso de Samos"],
	},
	{
		name: "Homeomería",
		description:
			"Postula que las partes más pequeñas de la materia comparten propiedades con sus sustancias.",
		image: "/assets/figures/ideas/homoeomeria.png",
		philosophers: ["Anaxágoras"],
		school: "Escuela Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "El Átomo",
		description:
			"Para los primeros atomistas, la materia consiste en partículas indivisibles en el vacío.",
		image: "/assets/figures/ideas/atom.png",
		philosophers: ["Demócrito", "Leucipo"],
		school: "Escuela Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Teoría de las Formas",
		description:
			"El mundo físico es reflejo imperfecto de las Formas - realidad eterna e inmutable.",
		image: "/assets/figures/ideas/theoryOfForms.jpeg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Platón"],
		school: "Escuela Platónica",
	},
	{
		name: "Alegoría de la Caverna",
		description:
			"Humanos como prisioneros viendo sombras. La filosofía libera para ver la verdadera realidad.",
		image: "/assets/figures/ideas/allegoryOfTheCave.jpeg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Platón"],
		school: "Escuela Platónica",
	},
	{
		name: "Unidad y Dualidad",
		description:
			"Jenócrates veía la unidad como deidad celestial masculina y dualidad como madre de los dioses.",
		image: "/assets/figures/ideas/unityAndDuality.jpg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Jenócrates"],
		school: "Escuela Platónica",
	},
	{
		name: "Arte fundamentado en la razón",
		description:
			"Habilidad artística basada en percepción racional de objetos y sus diferencias.",
		image: "/assets/figures/ideas/rational-art.png",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Espeusipo"],
		school: "Escuela Platónica",
	},
	{
		name: "Conócete a ti mismo",
		description:
			"La sabiduría comienza al reconocer la propia ignorancia y examinar creencias.",
		image: "/assets/figures/ideas/knowThyself.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Sócrates"],
		school: "Escuela Socrática",
	},
	{
		name: "Método Socrático",
		description:
			"Técnica de cuestionamiento para examinar creencias y revelar verdades mediante diálogo.",
		image: "/assets/figures/ideas/socraticMethod.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Sócrates"],
		school: "Escuela Socrática",
	},
	{
		name: "La virtud es conocimiento",
		description:
			"La excelencia moral viene del entendimiento; errores provienen de ignorancia.",
		image: "/assets/figures/ideas/virtueIsKnowledge.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Sócrates"],
		school: "Escuela Socrática",
	},
	{
		name: "Cuatro Causas",
		description:
			"Todo tiene cuatro causas: material, formal, eficiente y final.",
		image: "/assets/figures/ideas/fourcauses.png",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristóteles", "Teofrasto"],
		fontColor: "black",
		school: "Escuela Peripatética",
	},
	{
		name: "Justo Medio",
		description:
			"La virtud está en el equilibrio entre extremos de exceso y deficiencia.",
		image: "/assets/figures/ideas/goldenMean.jpeg",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristóteles", "Teofrasto"],
		fontColor: "black",
		school: "Escuela Peripatética",
	},
	{
		name: "Categorías del Ser",
		description:
			"Diez tipos fundamentales que clasifican existencias: sustancia, cantidad, calidad etc.",
		image: "/assets/figures/ideas/tenCategories.jpg",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristóteles"],
		fontColor: "black",
		school: "Escuela Peripatética",
	},
];

export { philosophers, ideas, schools };
