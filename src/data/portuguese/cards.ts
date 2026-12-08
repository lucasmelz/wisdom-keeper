import type { Idea, Philosopher, School } from "../../types/types";

const philosophers: Philosopher[] = [
	{
		name: "Sócrates",
		description:
			"Conhecido por seu método de questionamento para expor as limitações do conhecimento. Ele enfatizava a importância do autoconhecimento.",
		school: "Escola Socrática",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		image: "/assets/figures/philosophers/socrates.jpeg",
	},
	{
		name: "Platão",
		description:
			"Discípulo de Sócrates e professor de Aristóteles, seus escritos sobre justiça, beleza e conhecimento moldaram a filosofia ocidental.",
		image: "/assets/figures/philosophers/plato.jpg",
		school: "Escola Platônica",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Espeusipo",
		description:
			"Avançou a divisão tripartite da filosofia de Platão em Dialética, Ética e Física.",
		image: "/assets/figures/philosophers/speusippus.jpg",
		school: "Escola Platônica",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Xenócrates",
		description:
			"Fundiu a filosofia platônica com a matemática, argumentando que objetos matemáticos e Ideias são idênticos.",
		image: "/assets/figures/philosophers/xenocrates.jpg",
		school: "Escola Platônica",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
	},
	{
		name: "Aristóteles",
		description:
			"Aristóteles escreveu extensamente sobre lógica, metafísica, ética e ciência natural. Enfatizava a observação empírica e a sabedoria prática.",
		image: "/assets/figures/philosophers/aristotle.jpg",
		school: "Escola Peripatética",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
	{
		name: "Anaxímenes de Mileto",
		description:
			"Defendia que o ar é o elemento básico do universo, do qual todas as coisas são criadas.",
		image: "/assets/figures/philosophers/anaximenes.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Escola Jônica",
	},
	{
		name: "Anaximandro de Mileto",
		description:
			"Para Anaximandro, o princípio primordial da realidade é uma massa infinita e ilimitada (apeiron), não sujeita ao envelhecimento ou decadência.",
		image: "/assets/figures/philosophers/anaximander.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Escola Jônica",
	},
	{
		name: "Tales de Mileto",
		description:
			"Considerado o primeiro filósofo ocidental, também foi engenheiro e matemático. Defendia que a água era a origem de tudo.",
		image: "/assets/figures/philosophers/thales.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		school: "Escola Jônica",
	},
	{
		name: "Parmênides de Eleia",
		description:
			"O primeiro a escrever um texto na forma de prova filosófica. Para Parmênides, toda a realidade é una.",
		image: "/assets/figures/philosophers/parmenides.png",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Escola Eleática",
	},
	{
		name: "Melisso de Samos",
		description:
			"Melisso argumentava que a realidade é um todo único e infinito que não pode ser criado, destruído, dividido ou alterado.",
		image: "/assets/figures/philosophers/melissus.jpg",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Escola Eleática",
	},
	{
		name: "Zenão de Eleia",
		description:
			"Zenão criou paradoxos para argumentar contra a possibilidade de espaço, tempo e movimento. Conclusão: a realidade é una.",
		image: "/assets/figures/philosophers/zeno.png",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		school: "Escola Eleática",
	},
	{
		name: "Filolau",
		description:
			"Filolau defendia que as ideias de limite e ilimitado estão na base da realidade.",
		image: "/assets/figures/philosophers/philolaus.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		school: "Escola Pitagórica",
	},
	{
		name: "Pitágoras",
		description:
			"Pitágoras fez grandes descobertas matemáticas e criou a teoria dos intervalos musicais.",
		image: "/assets/figures/philosophers/pythagoras.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		school: "Escola Pitagórica",
	},
	{
		name: "Leucipo",
		description:
			"Leucipo propôs que tudo consiste em átomos indivisíveis separados pelo vácuo.",
		image: "/assets/figures/philosophers/leucippus.jpg",
		school: "Escola Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Demócrito",
		description:
			"Demócrito interessava-se por ética, matemática, música e cosmologia. Expandiu a teoria atômica.",
		image: "/assets/figures/philosophers/democritus.jpg",
		school: "Escola Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Anaxágoras",
		description:
			"Anaxágoras acreditava que átomos devem ter propriedades idênticas às substâncias resultantes, como umidade na água.",
		image: "/assets/figures/philosophers/anaxagoras.jpg",
		school: "Escola Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Heráclito",
		description:
			"Para Heráclito, a estrutura da realidade é um fluxo constante - sempre 'tornando-se', nunca 'sendo'.",
		image: "/assets/figures/philosophers/heraclitus.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		school: "Escola Heraclítica",
	},
	{
		name: "Crátilo",
		description:
			"Para Crátilo, a realidade é completamente particular (eventos individuais e momentos únicos no tempo).",
		image: "/assets/figures/philosophers/cratylus.jpeg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		school: "Escola Heraclítica",
	},
	{
		name: "Teofrasto",
		description:
			"Sucedeu Aristóteles na Escola Peripatética. Expandiu estudos de botânica e teoria ética.",
		image: "/assets/figures/philosophers/theophrastus.jpg",
		school: "Escola Peripatética",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
	{
		name: "Estratão de Lâmpsaco",
		description:
			"Conhecido como 'O Físico', focava em ciência natural e argumentava que a natureza opera por forças próprias.",
		image: "/assets/figures/philosophers/strato.jpg",
		school: "Escola Peripatética",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
	},
];

const schools: School[] = [
	{
		name: "Escola Jônica",
		description:
			"Aristóteles os chamava de 'filósofos naturais'. Sua principal questão: qual a origem do universo?",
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
		name: "Escola Heraclítica",
		description:
			"Sua máxima é a ideia de um mundo em mudança perpétua: panta rei (tudo flui).",
		image: "/assets/figures/schools/heracliteanSchool.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		founder: "Heráclito",
		philosophers: ["Heráclito", "Crátilo"],
	},
	{
		name: "Escola Eleática",
		description:
			"Acreditavam que os sentidos não revelam a verdadeira natureza da realidade - apenas o pensamento puro.",
		image: "/assets/figures/schools/eleaticSchool.jpg",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		fontColor: "black",
		founder: "Parmênides de Eleia",
		philosophers: ["Parmênides de Eleia", "Zenão de Eleia", "Melisso de Samos"],
	},
	{
		name: "Escola Pitagórica",
		description:
			"Acreditavam numa harmonia universal revelável através da matemática.",
		image: "/assets/figures/schools/pythagoreanSchool.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		founder: "Pitágoras",
		philosophers: ["Pitágoras", "Filolau"],
	},
	{
		name: "Escola Pluralista",
		description:
			"Criam que o universo é composto por incontáveis partículas invisíveis aos sentidos.",
		image: "/assets/figures/schools/pluralistSchool.jpg",
		founder: "Leucipo",
		philosophers: ["Leucipo", "Demócrito", "Anaxágoras"],
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Escola Socrática",
		description:
			"Enfatizava a investigação ética através do diálogo para descobrir verdades e alcançar virtude.",
		fontColor: "white",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		image: "/assets/figures/schools/socraticSchool.jpg",
		founder: "Sócrates",
		philosophers: ["Sócrates"],
	},
	{
		name: "Escola Platônica",
		description:
			"Buscavam a verdade através da dialética e estudo das Formas como realidade última.",
		image: "/assets/figures/schools/platonicSchool.png",
		founder: "Platão",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Platão", "Speusippus", "Xenócrates"],
	},
	{
		name: "Escola Peripatética",
		description:
			"Focavam em ciência natural, lógica e ética através de observação empírica e análise racional.",
		fontColor: "black",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		image: "/assets/figures/schools/peripatetics.jpg",
		founder: "Aristóteles",
		philosophers: ["Aristóteles", "Teofrasto", "Estratão de Lâmpsaco"],
	},
];

const ideas: Idea[] = [
	{
		name: "O primeiro cartógrafo ocidental",
		description:
			"Anaximandro criou o primeiro mapa conhecido pelos gregos antigos, representando três continentes: Europa, África e Ásia.",
		image: "/assets/figures/ideas/firstMap.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaximandro de Mileto"],
		school: "Escola Jônica",
	},
	{
		name: "O ilimitado (apeiron)",
		description:
			"Para Anaximandro, o princípio originário é um elemento indefinido contendo tudo de forma indiferenciada.",
		image: "/assets/figures/ideas/apeiron.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaximandro de Mileto"],
		school: "Escola Jônica",
	},
	{
		name: "Fogo como símbolo da mudança",
		description:
			"O fogo consome o persistente, simbolizando a transformação constante da realidade.",
		image: "/assets/figures/ideas/fire.jpg",
		backgroundImage: "/assets/backgrounds/heracliteanBackground.jpg",
		philosophers: ["Heráclito", "Crátilo"],
		school: "Escola Heraclítica",
	},
	{
		name: "Descoberta de Anaxímenes",
		description:
			"Anaxímenes foi o primeiro no Ocidente a inferir que a luz lunar é reflexo da solar.",
		image: "/assets/figures/ideas/discoveryAnaximenes.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaxímenes de Mileto"],
		school: "Escola Jônica",
	},
	{
		name: "Teorema de Tales",
		description:
			"Se AC é um diâmetro e B está na circunferência, o ângulo ∠ABC é reto.",
		image: "/assets/figures/ideas/thalesTheorem.png",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Tales de Mileto"],
		school: "Escola Jônica",
	},
	{
		name: "Água como Princípio Primordial",
		description:
			"Para Tales, todas as coisas derivam da água. O mundo flutua sobre água.",
		image: "/assets/figures/ideas/water.jpeg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Tales de Mileto"],
		school: "Escola Jônica",
	},
	{
		name: "Os Números",
		description:
			"Para os pitagóricos, números são princípios organizadores do universo.",
		image: "/assets/figures/ideas/theNumber.jpg",
		backgroundImage: "/assets/backgrounds/pythagoreanBackground.jpg",
		philosophers: ["Pitágoras", "Filolau"],
		school: "Escola Pitagórica",
	},
	{
		name: "O Ar",
		description:
			"Para Anaxímenes, o ar origina o mundo físico através de rarefação e condensação.",
		image: "/assets/figures/ideas/theAir.jpg",
		backgroundImage: "/assets/backgrounds/ionianBackground.png",
		philosophers: ["Anaxímenes de Mileto"],
		school: "Escola Jônica",
	},
	{
		name: "O Ser é Um",
		description: "Toda realidade é uma unidade indivisível, contínua e eterna.",
		backgroundImage: "/assets/backgrounds/eleaticsBackground.jpg",
		image: "/assets/figures/ideas/monism.jpg",
		fontColor: "black",
		school: "Escola Eleática",
		philosophers: ["Parmênides de Eleia", "Zenão de Eleia", "Melisso de Samos"],
	},
	{
		name: "Homeomeria",
		description:
			"Postula que as menores partes da matéria compartilham propriedades com suas substâncias.",
		image: "/assets/figures/ideas/homoeomeria.png",
		philosophers: ["Anaxágoras"],
		school: "Escola Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "O Átomo",
		description:
			"Para os primeiros atomistas, a matéria consiste em partículas indivisíveis no vácuo.",
		image: "/assets/figures/ideas/atom.png",
		philosophers: ["Demócrito", "Leucipo"],
		school: "Escola Pluralista",
		backgroundImage: "/assets/backgrounds/pluralistsBackground.jpg",
	},
	{
		name: "Teoria das Formas",
		description:
			"O mundo físico é reflexo imperfeito das Formas - realidade eterna e imutável.",
		image: "/assets/figures/ideas/theoryOfForms.jpeg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Platão"],
		school: "Escola Platônica",
	},
	{
		name: "Alegoria da Caverna",
		description:
			"Humanos como prisioneiros vendo sombras. A filosofia liberta para ver a verdadeira realidade.",
		image: "/assets/figures/ideas/allegoryOfTheCave.jpeg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Platão"],
		school: "Escola Platônica",
	},
	{
		name: "Unidade e Dualidade",
		description:
			"Xenócrates via a unidade como divindade celestial masculina e dualidade como mãe dos deuses.",
		image: "/assets/figures/ideas/unityAndDuality.jpg",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Xenócrates"],
		school: "Escola Platônica",
	},
	{
		name: "Arte fundamentada na razão",
		description:
			"Habilidade artística baseada na percepção racional de objetos e suas diferenças.",
		image: "/assets/figures/ideas/rational-art.png",
		backgroundImage: "/assets/backgrounds/platonistsBackground.jpg",
		philosophers: ["Espeusipo"],
		school: "Escola Platônica",
	},
	{
		name: "Conhece-te a ti mesmo",
		description:
			"A sabedoria começa ao reconhecer a própria ignorância e examinar crenças.",
		image: "/assets/figures/ideas/knowThyself.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Sócrates"],
		school: "Escola Socrática",
	},
	{
		name: "Método Socrático",
		description:
			"Técnica de questionamento para examinar crenças e revelar verdades via diálogo.",
		image: "/assets/figures/ideas/socraticMethod.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Sócrates"],
		school: "Escola Socrática",
	},
	{
		name: "A virtude é conhecimento",
		description:
			"Excelência moral vem do entendimento; erros decorrem da ignorância.",
		image: "/assets/figures/ideas/virtueIsKnowledge.jpeg",
		backgroundImage: "/assets/backgrounds/socraticBackground.jpg",
		philosophers: ["Sócrates"],
		school: "Escola Socrática",
	},
	{
		name: "Quatro Causas",
		description: "Tudo tem quatro causas: material, formal, eficiente e final.",
		image: "/assets/figures/ideas/fourcauses.png",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristóteles", "Teofrasto"],
		fontColor: "black",
		school: "Escola Peripatética",
	},
	{
		name: "Justa Medida",
		description:
			"A virtude está no equilíbrio entre extremos de excesso e falta.",
		image: "/assets/figures/ideas/goldenMean.jpeg",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristóteles", "Teofrasto"],
		fontColor: "black",
		school: "Escola Peripatética",
	},
	{
		name: "Categorias do Ser",
		description:
			"Dez tipos fundamentais classificando existências: substância, quantidade, qualidade etc.",
		image: "/assets/figures/ideas/tenCategories.jpg",
		backgroundImage: "/assets/backgrounds/aristotelicBackground.jpg",
		philosophers: ["Aristóteles"],
		fontColor: "black",
		school: "Escola Peripatética",
	},
];

export { philosophers, ideas, schools };
