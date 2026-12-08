import React from "react";
import type { Language } from "../types/types";

const getTimelineWarningCaption = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Alerta: disrupção na linha do tempo!";
		}
		case "Spanish": {
			return "Advertencia: Alteración de la línea temporal";
		}
		default: {
			return "Warning: Timeline Disruption";
		}
	}
};

const getAcceptPenaltyCaption = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Aceitar Penalidade";
		}
		case "Spanish": {
			return "Aceptar Penalización";
		}
		default: {
			return "Accept Penalty";
		}
	}
};

const getTakeQuizCaption = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Responder Quiz";
		}
		case "Spanish": {
			return "Responder Quiz";
		}
		default: {
			return "Take Quiz";
		}
	}
};

const getCorrectAnswerCaption = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Correto! A penalidade não será aplicada.";
		}
		case "Spanish": {
			return "¡Correcto! La penalidad no será aplicada.";
		}
		default: {
			return "Correct! The penalty will not be applied.";
		}
	}
};

const getWrongAnswerCaption = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Resposta errada! A penalidade será aplicada.";
		}
		case "Spanish": {
			return "¡Incorrecto! La penalidad será aplicada.";
		}
		default: {
			return "Wrong answer. The penalty will be applied.";
		}
	}
};

const getSubmitAnswerCaption = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Submeter";
		}
		case "Spanish": {
			return "Someter";
		}
		default: {
			return "Submit Answer";
		}
	}
};

export {
	getTimelineWarningCaption,
	getAcceptPenaltyCaption,
	getTakeQuizCaption,
	getCorrectAnswerCaption,
	getWrongAnswerCaption,
	getSubmitAnswerCaption,
};
