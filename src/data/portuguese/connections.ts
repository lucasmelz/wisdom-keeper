import { Vector3 } from "three";
import type { Connection } from "../../types/types";

const connections: Connection[] = [
	{
		cards: ["Sócrates", "Escola Socrática"],
		points: [new Vector3(0, 0.7, 0), new Vector3(0, 0.7, 10)],
		isActive: false,
	},
	{
		cards: ["Sócrates", "Método Socrático"],
		points: [new Vector3(0, 0.7, -10), new Vector3(0, 0.7, 0)],
		isActive: false,
	},
	{
		cards: ["Sócrates", "Conhece-te a ti mesmo"],
		points: [
			new Vector3(-1.5, 0.7, 0),
			new Vector3(-1.5, 0.7, -4.05),
			new Vector3(-8.7, 0.7, -4.05),
			new Vector3(-8.7, 0.7, -8),
		],
		isActive: false,
	},
	{
		cards: ["Sócrates", "A virtude é conhecimento"],
		points: [
			new Vector3(1.5, 0.7, 0),
			new Vector3(1.5, 0.7, -4.05),
			new Vector3(8.7, 0.7, -4.05),
			new Vector3(8.7, 0.7, -8),
		],
		isActive: false,
	},
	{
		cards: ["Escola Platônica", "Platão"],
		points: [new Vector3(0, 0.7, -25), new Vector3(0, 0.7, -35)],
		isActive: false,
	},
	{
		cards: ["Escola Platônica", "Espeusipo"],
		points: [
			new Vector3(-1.5, 0.7, -22),
			new Vector3(-1.5, 0.7, -29.9),
			new Vector3(-13.15, 0.7, -29.9),
			new Vector3(-13.15, 0.7, -31.9),
		],
		isActive: false,
	},
	{
		cards: ["Escola Platônica", "Xenócrates"],
		points: [
			new Vector3(1.5, 0.7, -22),
			new Vector3(1.5, 0.7, -29.9),
			new Vector3(13.15, 0.7, -29.9),
			new Vector3(13.15, 0.7, -31.9),
		],
		isActive: false,
	},
	{
		cards: ["Platão", "Teoria das Formas"],
		points: [
			new Vector3(-1.5, 0.7, -35),
			new Vector3(-1.5, 0.7, -42.1),
			new Vector3(-4.4, 0.7, -42.1),
			new Vector3(-4.4, 0.7, -45.1),
		],
		isActive: false,
	},
	{
		cards: ["Platão", "Alegoria da Caverna"],
		points: [
			new Vector3(1.5, 0.7, -35),
			new Vector3(1.5, 0.7, -42.1),
			new Vector3(4.4, 0.7, -42.1),
			new Vector3(4.4, 0.7, -45.1),
		],
		isActive: false,
	},
	{
		cards: ["Xenócrates", "Unidade e Dualidade"],
		points: [new Vector3(13.15, 0.7, -35), new Vector3(13.15, 0.7, -45.1)],
		isActive: false,
	},
	{
		cards: ["Espeusipo", "Arte fundamentada na razão"],
		points: [new Vector3(-13.15, 0.7, -35), new Vector3(-13.15, 0.7, -45.1)],
		isActive: false,
	},
	{
		cards: ["Escola Peripatética", "Aristóteles"],
		points: [new Vector3(0, 0.7, -65), new Vector3(0, 0.7, -75)],
		isActive: false,
	},
	{
		cards: ["Aristóteles", "Quatro Causas"],
		points: [new Vector3(0, 0.7, -75), new Vector3(0, 0.7, -85)],
		isActive: false,
	},
	{
		cards: ["Aristóteles", "Justa Medida"],
		points: [
			new Vector3(1.5, 0.7, -78),
			new Vector3(1.5, 0.7, -80),
			new Vector3(7.8, 0.7, -80),
			new Vector3(7.8, 0.7, -83),
		],
		isActive: false,
	},
	{
		cards: ["Teofrasto", "Justa Medida"],
		points: [
			new Vector3(12, 0.7, -78),
			new Vector3(12, 0.7, -80),
			new Vector3(9.5, 0.7, -80),
			new Vector3(9.5, 0.7, -85),
		],
		isActive: false,
	},
	{
		cards: ["Aristóteles", "Categorias do Ser"],
		points: [
			new Vector3(-1.5, 0.7, -78),
			new Vector3(-1.5, 0.7, -80),
			new Vector3(-8.5, 0.7, -80),
			new Vector3(-8.5, 0.7, -83),
		],
		isActive: false,
	},
	{
		cards: ["Escola Peripatética", "Estratão de Lâmpsaco"],
		points: [
			new Vector3(-1.5, 0.7, -62),
			new Vector3(-1.5, 0.7, -67.9),
			new Vector3(-12, 0.7, -67.9),
			new Vector3(-12, 0.7, -69.9),
		],
		isActive: false,
	},
	{
		cards: ["Escola Peripatética", "Teofrasto"],
		points: [
			new Vector3(1.5, 0.7, -62),
			new Vector3(1.5, 0.7, -67.9),
			new Vector3(12, 0.7, -67.9),
			new Vector3(12, 0.7, -69.9),
		],
		isActive: false,
	},
	{
		cards: ["Escola Eleática", "Melisso de Samos"],
		points: [
			new Vector3(-23.9, 0.7, 34),
			new Vector3(-23.9, 0.7, 31.95),
			new Vector3(-31.2, 0.7, 31.95),
			new Vector3(-31.2, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Escola Eleática", "Zenão de Eleia"],
		points: [
			new Vector3(-20.9, 0.7, 34),
			new Vector3(-20.9, 0.7, 31.95),
			new Vector3(-13.6, 0.7, 31.95),
			new Vector3(-13.6, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Escola Eleática", "Parmênides de Eleia"],
		points: [new Vector3(-22.4, 0.7, 33), new Vector3(-22.4, 0.7, 29)],
		isActive: false,
	},
	{
		cards: ["Parmênides de Eleia", "O Ser é Um"],
		points: [new Vector3(-22.4, 0.7, 23), new Vector3(-22.4, 0.7, 19)],
		isActive: false,
	},
	{
		cards: ["Zenão de Eleia", "O Ser é Um"],
		points: [
			new Vector3(-13.6, 0.7, 21),
			new Vector3(-13.6, 0.7, 20.1),
			new Vector3(-20.9, 0.7, 20.1),
			new Vector3(-20.9, 0.7, 18),
		],
		isActive: false,
	},
	{
		cards: ["Melisso de Samos", "O Ser é Um"],
		points: [
			new Vector3(-31.2, 0.7, 21),
			new Vector3(-31.2, 0.7, 20.1),
			new Vector3(-23.9, 0.7, 20.1),
			new Vector3(-23.9, 0.7, 18),
		],
		isActive: false,
	},
	{
		cards: ["Escola Pitagórica", "Pitágoras"],
		points: [new Vector3(-34.3, 0.7, 56), new Vector3(-34.3, 0.7, 60)],
		isActive: false,
	},
	{
		cards: ["Escola Pitagórica", "Filolau"],
		points: [
			new Vector3(-35.7, 0.7, 60),
			new Vector3(-35.7, 0.7, 58.1),
			new Vector3(-42.8, 0.7, 58.1),
			new Vector3(-42.8, 0.7, 56.2),
		],
		isActive: false,
	},
	{
		cards: ["Pitágoras", "Os Números"],
		points: [new Vector3(-34.3, 0.7, 50), new Vector3(-34.3, 0.7, 42)],
		isActive: false,
	},
	{
		cards: ["Filolau", "Os Números"],
		points: [
			new Vector3(-42.8, 0.7, 50),
			new Vector3(-42.8, 0.7, 46),
			new Vector3(-35.7, 0.7, 46),
			new Vector3(-35.7, 0.7, 44),
		],
		isActive: false,
	},
	{
		cards: ["Escola Heraclítica", "Heráclito"],
		points: [new Vector3(34.3, 0.7, 56), new Vector3(34.3, 0.7, 60)],
		isActive: false,
	},
	{
		cards: ["Escola Heraclítica", "Crátilo"],
		points: [
			new Vector3(35.7, 0.7, 60),
			new Vector3(35.7, 0.7, 58.1),
			new Vector3(42.8, 0.7, 58.1),
			new Vector3(42.8, 0.7, 56.2),
		],
		isActive: false,
	},
	{
		cards: ["Heráclito", "Fogo como símbolo da mudança"],
		points: [new Vector3(34.3, 0.7, 50), new Vector3(34.3, 0.7, 42)],
		isActive: false,
	},
	{
		cards: ["Crátilo", "Fogo como símbolo da mudança"],
		points: [
			new Vector3(42.8, 0.7, 50),
			new Vector3(42.8, 0.7, 46),
			new Vector3(35.7, 0.7, 46),
			new Vector3(35.7, 0.7, 44),
		],
		isActive: false,
	},
	{
		cards: ["Escola Pluralista", "Anaxágoras"],
		points: [
			new Vector3(23.9, 0.7, 34),
			new Vector3(23.9, 0.7, 31.95),
			new Vector3(31.2, 0.7, 31.95),
			new Vector3(31.2, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Escola Pluralista", "Demócrito"],
		points: [
			new Vector3(20.9, 0.7, 34),
			new Vector3(20.9, 0.7, 31.95),
			new Vector3(13.6, 0.7, 31.95),
			new Vector3(13.6, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Escola Pluralista", "Leucipo"],
		points: [new Vector3(22.4, 0.7, 33), new Vector3(22.4, 0.7, 29)],
		isActive: false,
	},
	{
		cards: ["Leucipo", "O Átomo"],
		points: [
			new Vector3(22.4, 0.7, 21),
			new Vector3(22.4, 0.7, 20),
			new Vector3(19.01, 0.7, 20),
			new Vector3(19.01, 0.7, 19),
		],
		isActive: false,
	},
	{
		cards: ["Demócrito", "O Átomo"],
		points: [
			new Vector3(13.6, 0.7, 21),
			new Vector3(13.6, 0.7, 20),
			new Vector3(17.15, 0.7, 20),
			new Vector3(17.15, 0.7, 19),
		],
		isActive: false,
	},
	{
		cards: ["Anaxágoras", "Homeomeria"],
		points: [new Vector3(31.2, 0.7, 21), new Vector3(31.2, 0.7, 19)],
		isActive: false,
	},
	{
		cards: ["Escola Jônica", "Tales de Mileto"],
		points: [new Vector3(0, 0.7, 65), new Vector3(0, 0.7, 75)],
		isActive: false,
	},
	{
		cards: ["Escola Jônica", "Anaximandro de Mileto"],
		points: [
			new Vector3(-1.5, 0.7, 71),
			new Vector3(-1.5, 0.7, 70.1),
			new Vector3(-18.15, 0.7, 70.1),
			new Vector3(-18.15, 0.7, 69.1),
		],
		isActive: false,
	},
	{
		cards: ["Escola Jônica", "Anaxímenes de Mileto"],
		points: [
			new Vector3(1.5, 0.7, 71),
			new Vector3(1.5, 0.7, 70.1),
			new Vector3(18.15, 0.7, 70.1),
			new Vector3(18.15, 0.7, 69.1),
		],
		isActive: false,
	},
	{
		cards: ["Anaximandro de Mileto", "O primeiro cartógrafo ocidental"],
		points: [
			new Vector3(-19, 0.7, 60),
			new Vector3(-19, 0.7, 58),
			new Vector3(-22.5, 0.7, 58),
			new Vector3(-22.5, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaximandro de Mileto", "O ilimitado (apeiron)"],
		points: [
			new Vector3(-17.2, 0.7, 60),
			new Vector3(-17.2, 0.7, 58),
			new Vector3(-13.7, 0.7, 58),
			new Vector3(-13.7, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaxímenes de Mileto", "Descoberta de Anaxímenes"],
		points: [
			new Vector3(19, 0.7, 60),
			new Vector3(19, 0.7, 58),
			new Vector3(22.5, 0.7, 58),
			new Vector3(22.5, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaxímenes de Mileto", "O Ar"],
		points: [
			new Vector3(17.2, 0.7, 60),
			new Vector3(17.2, 0.7, 58),
			new Vector3(13.7, 0.7, 58),
			new Vector3(13.7, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Tales de Mileto", "Teorema de Tales"],
		points: [
			new Vector3(-0.85, 0.7, 60),
			new Vector3(-0.85, 0.7, 58),
			new Vector3(-4.35, 0.7, 58),
			new Vector3(-4.35, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Tales de Mileto", "Água como Princípio Primordial"],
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
