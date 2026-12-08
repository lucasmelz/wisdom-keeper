import { Link } from "react-router";
import { useSettings } from "./settings";
import { type ShellStrings, shellStrings } from "./strings";
import { menuButton, titleFontFamily } from "./styles";

/** Stands in for a mode that isn't built yet. */
export const ComingSoon = ({
	title,
}: {
	title: keyof Pick<ShellStrings, "versusComputer" | "room" | "gallery">;
}) => {
	const strings = shellStrings[useSettings((settings) => settings.language)];

	return (
		<div className="w-screen h-screen flex flex-col items-center justify-center gap-6 text-white">
			<div className="bg-black/60 rounded-xl p-8 flex flex-col items-center gap-6">
				<h1 className="text-5xl" style={{ fontFamily: titleFontFamily }}>
					{strings[title]}
				</h1>
				<p className="text-2xl">{strings.comingSoon}</p>
				<Link to="/" className={menuButton}>
					{strings.mainMenu}
				</Link>
			</div>
		</div>
	);
};
