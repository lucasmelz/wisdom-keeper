import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { defaultSettings, useSettings } from "../app/settings";
import { useCardDisplay } from "./useCardDisplay";

beforeEach(() => {
	localStorage.clear();
	useSettings.setState(defaultSettings);
});

describe("useCardDisplay", () => {
	it("draws a Card in the language the player chose", () => {
		useSettings.setState({ language: "Portuguese" });

		const { result } = renderHook(() => useCardDisplay("parmenides"));

		expect(result.current).toEqual({
			title: "Parmênides de Eleia",
			description:
				"O primeiro a escrever um texto na forma de prova filosófica. Para Parmênides, toda a realidade é una.",
			image: "assets/figures/philosophers/parmenides.png",
			background: "assets/backgrounds/eleaticsBackground.jpg",
			fontColor: "black",
		});
	});

	it("redraws the Card when the player changes language", () => {
		const { result } = renderHook(() => useCardDisplay("parmenides"));
		expect(result.current.title).toBe("Parmenides of Elea");

		act(() => useSettings.getState().setLanguage("Spanish"));

		expect(result.current.title).toBe("Parménides de Elea");
	});
});
