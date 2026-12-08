import React, { useMemo } from "react";
import { useSettings } from "../app/settings";
import {
	fifthRule as getFifthRule,
	firstParagraph as getFirstParagraph,
	firstRule as getFirstRule,
	fourthRule as getFourthRule,
	header as getHeader,
	secondParagraph as getSecondParagraph,
	secondRule as getSecondRule,
	sixthRule as getSixthRule,
	thirdRule as getThirdRule,
} from "../data/getRules";

type RulesPopupProps = {
	onClosePopup: () => void;
};

const RulesPopup = ({ onClosePopup }: RulesPopupProps) => {
	const language = useSettings((settings) => settings.language);

	const header = useMemo(() => getHeader(language), [language]);
	const firstParagraph = useMemo(() => getFirstParagraph(language), [language]);
	const secondParagraph = useMemo(
		() => getSecondParagraph(language),
		[language],
	);
	const firstRule = useMemo(() => getFirstRule(language), [language]);
	const secondRule = useMemo(() => getSecondRule(language), [language]);
	const thirdRule = useMemo(() => getThirdRule(language), [language]);
	const fourthRule = useMemo(() => getFourthRule(language), [language]);
	const fifthRule = useMemo(() => getFifthRule(language), [language]);
	const sixthRule = useMemo(() => getSixthRule(language), [language]);

	return (
		<div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 text-black">
			<div
				className="p-6 rounded-lg max-w-2xl bg-cover text-lg flex justify-center items-center flex-col gap-4"
				style={{ backgroundImage: 'url("assets/popupbackground.jpeg")' }}
			>
				<h1 className="text-3xl font-semibold mb-2">{header}</h1>
				<p className="text-xl text-justify indent-3">{firstParagraph}</p>
				<p className="text-xl text-justify indent-3">{secondParagraph}</p>
				<ul className="list-disc text-xl mx-5 flex gap-2 flex-col">
					<li>{firstRule}</li>
					<li>{secondRule}</li>
					<li>{thirdRule}</li>
					<li>{fourthRule}</li>
					<li>{fifthRule}</li>
					<li>{sixthRule}</li>
				</ul>

				<button
					type="button"
					onClick={() => {
						onClosePopup();
					}}
					className="px-4 py-2 w-54 bg-green-600 text-white rounded hover:bg-green-700 font-semibold mt-4 cursor-pointer"
				>
					OK
				</button>
			</div>
		</div>
	);
};

export { RulesPopup };
