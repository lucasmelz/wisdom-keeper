import { Vector3 } from "three";
import type { Connection } from "../../types/types";

const connections: Connection[] = [
	{
		cards: ["Sócrates", "Escuela Socrática"],
		points: [new Vector3(0, 0.7, 0), new Vector3(0, 0.7, 10)],
		isActive: false,
	},
	{
		cards: ["Sócrates", "Método Socrático"],
		points: [new Vector3(0, 0.7, -10), new Vector3(0, 0.7, 0)],
		isActive: false,
	},
	{
		cards: ["Sócrates", "Conócete a ti mismo"],
		points: [
			new Vector3(-1.5, 0.7, 0),
			new Vector3(-1.5, 0.7, -4.05),
			new Vector3(-8.7, 0.7, -4.05),
			new Vector3(-8.7, 0.7, -8),
		],
		isActive: false,
	},
	{
		cards: ["Sócrates", "La virtud es conocimiento"],
		points: [
			new Vector3(1.5, 0.7, 0),
			new Vector3(1.5, 0.7, -4.05),
			new Vector3(8.7, 0.7, -4.05),
			new Vector3(8.7, 0.7, -8),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Platónica", "Platón"],
		points: [new Vector3(0, 0.7, -25), new Vector3(0, 0.7, -35)],
		isActive: false,
	},
	{
		cards: ["Escuela Platónica", "Espeusipo"],
		points: [
			new Vector3(-1.5, 0.7, -22),
			new Vector3(-1.5, 0.7, -29.9),
			new Vector3(-13.15, 0.7, -29.9),
			new Vector3(-13.15, 0.7, -31.9),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Platónica", "Jenócrates"],
		points: [
			new Vector3(1.5, 0.7, -22),
			new Vector3(1.5, 0.7, -29.9),
			new Vector3(13.15, 0.7, -29.9),
			new Vector3(13.15, 0.7, -31.9),
		],
		isActive: false,
	},
	{
		cards: ["Platón", "Teoría de las Formas"],
		points: [
			new Vector3(-1.5, 0.7, -35),
			new Vector3(-1.5, 0.7, -42.1),
			new Vector3(-4.4, 0.7, -42.1),
			new Vector3(-4.4, 0.7, -45.1),
		],
		isActive: false,
	},
	{
		cards: ["Platón", "Alegoría de la Caverna"],
		points: [
			new Vector3(1.5, 0.7, -35),
			new Vector3(1.5, 0.7, -42.1),
			new Vector3(4.4, 0.7, -42.1),
			new Vector3(4.4, 0.7, -45.1),
		],
		isActive: false,
	},
	{
		cards: ["Jenócrates", "Unidad y Dualidad"],
		points: [new Vector3(13.15, 0.7, -35), new Vector3(13.15, 0.7, -45.1)],
		isActive: false,
	},
	{
		cards: ["Espeusipo", "Arte fundamentado en la razón"],
		points: [new Vector3(-13.15, 0.7, -35), new Vector3(-13.15, 0.7, -45.1)],
		isActive: false,
	},
	{
		cards: ["Escuela Peripatética", "Aristóteles"],
		points: [new Vector3(0, 0.7, -65), new Vector3(0, 0.7, -75)],
		isActive: false,
	},
	{
		cards: ["Aristóteles", "Cuatro Causas"],
		points: [new Vector3(0, 0.7, -75), new Vector3(0, 0.7, -85)],
		isActive: false,
	},
	{
		cards: ["Aristóteles", "Justo Medio"],
		points: [
			new Vector3(1.5, 0.7, -78),
			new Vector3(1.5, 0.7, -80),
			new Vector3(7.8, 0.7, -80),
			new Vector3(7.8, 0.7, -83),
		],
		isActive: false,
	},
	{
		cards: ["Teofrasto", "Justo Medio"],
		points: [
			new Vector3(12, 0.7, -78),
			new Vector3(12, 0.7, -80),
			new Vector3(9.5, 0.7, -80),
			new Vector3(9.5, 0.7, -85),
		],
		isActive: false,
	},
	{
		cards: ["Aristóteles", "Categorías del Ser"],
		points: [
			new Vector3(-1.5, 0.7, -78),
			new Vector3(-1.5, 0.7, -80),
			new Vector3(-8.5, 0.7, -80),
			new Vector3(-8.5, 0.7, -83),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Peripatética", "Estratón de Lámpsaco"],
		points: [
			new Vector3(-1.5, 0.7, -62),
			new Vector3(-1.5, 0.7, -67.9),
			new Vector3(-12, 0.7, -67.9),
			new Vector3(-12, 0.7, -69.9),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Peripatética", "Teofrasto"],
		points: [
			new Vector3(1.5, 0.7, -62),
			new Vector3(1.5, 0.7, -67.9),
			new Vector3(12, 0.7, -67.9),
			new Vector3(12, 0.7, -69.9),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Eleática", "Meliso de Samos"],
		points: [
			new Vector3(-23.9, 0.7, 34),
			new Vector3(-23.9, 0.7, 31.95),
			new Vector3(-31.2, 0.7, 31.95),
			new Vector3(-31.2, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Eleática", "Zenón de Elea"],
		points: [
			new Vector3(-20.9, 0.7, 34),
			new Vector3(-20.9, 0.7, 31.95),
			new Vector3(-13.6, 0.7, 31.95),
			new Vector3(-13.6, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Eleática", "Parménides de Elea"],
		points: [new Vector3(-22.4, 0.7, 33), new Vector3(-22.4, 0.7, 29)],
		isActive: false,
	},
	{
		cards: ["Parménides de Elea", "El Ser es Uno"],
		points: [new Vector3(-22.4, 0.7, 23), new Vector3(-22.4, 0.7, 19)],
		isActive: false,
	},
	{
		cards: ["Zenón de Elea", "El Ser es Uno"],
		points: [
			new Vector3(-13.6, 0.7, 21),
			new Vector3(-13.6, 0.7, 20.1),
			new Vector3(-20.9, 0.7, 20.1),
			new Vector3(-20.9, 0.7, 18),
		],
		isActive: false,
	},
	{
		cards: ["Meliso de Samos", "El Ser es Uno"],
		points: [
			new Vector3(-31.2, 0.7, 21),
			new Vector3(-31.2, 0.7, 20.1),
			new Vector3(-23.9, 0.7, 20.1),
			new Vector3(-23.9, 0.7, 18),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Pitagórica", "Pitágoras"],
		points: [new Vector3(-34.3, 0.7, 56), new Vector3(-34.3, 0.7, 60)],
		isActive: false,
	},
	{
		cards: ["Escuela Pitagórica", "Filolao"],
		points: [
			new Vector3(-35.7, 0.7, 60),
			new Vector3(-35.7, 0.7, 58.1),
			new Vector3(-42.8, 0.7, 58.1),
			new Vector3(-42.8, 0.7, 56.2),
		],
		isActive: false,
	},
	{
		cards: ["Pitágoras", "Los Números"],
		points: [new Vector3(-34.3, 0.7, 50), new Vector3(-34.3, 0.7, 42)],
		isActive: false,
	},
	{
		cards: ["Filolao", "Los Números"],
		points: [
			new Vector3(-42.8, 0.7, 50),
			new Vector3(-42.8, 0.7, 46),
			new Vector3(-35.7, 0.7, 46),
			new Vector3(-35.7, 0.7, 44),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Heraclitiana", "Heráclito"],
		points: [new Vector3(34.3, 0.7, 56), new Vector3(34.3, 0.7, 60)],
		isActive: false,
	},
	{
		cards: ["Escuela Heraclitiana", "Crátilo"],
		points: [
			new Vector3(35.7, 0.7, 60),
			new Vector3(35.7, 0.7, 58.1),
			new Vector3(42.8, 0.7, 58.1),
			new Vector3(42.8, 0.7, 56.2),
		],
		isActive: false,
	},
	{
		cards: ["Heráclito", "Fuego como símbolo del cambio"],
		points: [new Vector3(34.3, 0.7, 50), new Vector3(34.3, 0.7, 42)],
		isActive: false,
	},
	{
		cards: ["Crátilo", "Fuego como símbolo del cambio"],
		points: [
			new Vector3(42.8, 0.7, 50),
			new Vector3(42.8, 0.7, 46),
			new Vector3(35.7, 0.7, 46),
			new Vector3(35.7, 0.7, 44),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Pluralista", "Anaxágoras"],
		points: [
			new Vector3(23.9, 0.7, 34),
			new Vector3(23.9, 0.7, 31.95),
			new Vector3(31.2, 0.7, 31.95),
			new Vector3(31.2, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Pluralista", "Demócrito"],
		points: [
			new Vector3(20.9, 0.7, 34),
			new Vector3(20.9, 0.7, 31.95),
			new Vector3(13.6, 0.7, 31.95),
			new Vector3(13.6, 0.7, 29),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Pluralista", "Leucipo"],
		points: [new Vector3(22.4, 0.7, 33), new Vector3(22.4, 0.7, 29)],
		isActive: false,
	},
	{
		cards: ["Leucipo", "El Átomo"],
		points: [
			new Vector3(22.4, 0.7, 21),
			new Vector3(22.4, 0.7, 20),
			new Vector3(19.01, 0.7, 20),
			new Vector3(19.01, 0.7, 19),
		],
		isActive: false,
	},
	{
		cards: ["Demócrito", "El Átomo"],
		points: [
			new Vector3(13.6, 0.7, 21),
			new Vector3(13.6, 0.7, 20),
			new Vector3(17.15, 0.7, 20),
			new Vector3(17.15, 0.7, 19),
		],
		isActive: false,
	},
	{
		cards: ["Anaxágoras", "Homeomería"],
		points: [new Vector3(31.2, 0.7, 21), new Vector3(31.2, 0.7, 19)],
		isActive: false,
	},
	{
		cards: ["Escuela Jónica", "Tales de Mileto"],
		points: [new Vector3(0, 0.7, 65), new Vector3(0, 0.7, 75)],
		isActive: false,
	},
	{
		cards: ["Escuela Jónica", "Anaximandro de Mileto"],
		points: [
			new Vector3(-1.5, 0.7, 71),
			new Vector3(-1.5, 0.7, 70.1),
			new Vector3(-18.15, 0.7, 70.1),
			new Vector3(-18.15, 0.7, 69.1),
		],
		isActive: false,
	},
	{
		cards: ["Escuela Jónica", "Anaxímenes de Mileto"],
		points: [
			new Vector3(1.5, 0.7, 71),
			new Vector3(1.5, 0.7, 70.1),
			new Vector3(18.15, 0.7, 70.1),
			new Vector3(18.15, 0.7, 69.1),
		],
		isActive: false,
	},
	{
		cards: ["Anaximandro de Mileto", "El primer cartógrafo occidental"],
		points: [
			new Vector3(-19, 0.7, 60),
			new Vector3(-19, 0.7, 58),
			new Vector3(-22.5, 0.7, 58),
			new Vector3(-22.5, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaximandro de Mileto", "Lo ilimitado (apeiron)"],
		points: [
			new Vector3(-17.2, 0.7, 60),
			new Vector3(-17.2, 0.7, 58),
			new Vector3(-13.7, 0.7, 58),
			new Vector3(-13.7, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaxímenes de Mileto", "Descubrimiento de Anaxímenes"],
		points: [
			new Vector3(19, 0.7, 60),
			new Vector3(19, 0.7, 58),
			new Vector3(22.5, 0.7, 58),
			new Vector3(22.5, 0.7, 56),
		],
		isActive: false,
	},
	{
		cards: ["Anaxímenes de Mileto", "El Aire"],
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
		cards: ["Tales de Mileto", "Agua como Principio Primordial"],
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
