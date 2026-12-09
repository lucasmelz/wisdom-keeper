import { useEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useSettings } from "../app/settings";
import { shellStrings } from "../app/strings";
import { menuButton, titleFontFamily } from "../app/styles";
import type { CardId } from "../cards";
import { GalleryGrid } from "./GalleryGrid";
import { Inspector } from "./Inspector";
import { studyOrder } from "./study";

/**
 * History state of an inspector entry that sits on top of a `#/gallery`
 * entry, so Back (or Close) returns to the grid.
 */
const overGrid = { galleryInspector: "over-grid" } as const;

const isOverGrid = (state: unknown) =>
	typeof state === "object" &&
	state !== null &&
	(state as Record<string, unknown>).galleryInspector ===
		overGrid.galleryInspector;

/**
 * `#/gallery` and `#/gallery/:cardId`: every Card on a 3D grid in study
 * order, and the inspector for the Card the URL names. Local state only.
 */
export const GalleryRoute = () => {
	const { cardId } = useParams();
	const { state } = useLocation();
	const navigate = useNavigate();
	const language = useSettings((settings) => settings.language);
	const strings = shellStrings[language];

	const isCard = cardId !== undefined && studyOrder.includes(cardId);
	const fromGrid = isOverGrid(state);
	// The inspector opens once its entry sits over a grid entry.
	const openId = isCard && fromGrid ? cardId : undefined;

	// A link that names no Card shows the grid. A Card opened straight from
	// its link gets a grid entry behind it, so Back closes the inspector.
	const rewriting = useRef(false);
	useEffect(() => {
		if (cardId === undefined || fromGrid || rewriting.current) return;
		rewriting.current = true;
		void (async () => {
			await navigate("/gallery", { replace: true });
			if (isCard) await navigate(`/gallery/${cardId}`, { state: overGrid });
			rewriting.current = false;
		})();
	}, [cardId, isCard, fromGrid, navigate]);

	// Closing the inspector hands focus back to the Card's grid button.
	const buttons = useRef(new Map<CardId, HTMLButtonElement>());
	const lastOpen = useRef<CardId | undefined>(undefined);
	useEffect(() => {
		if (openId) {
			lastOpen.current = openId;
		} else if (lastOpen.current) {
			buttons.current.get(lastOpen.current)?.focus();
			lastOpen.current = undefined;
		}
	}, [openId]);

	// Opening pushes an inspector entry over the grid; Close goes back to the
	// grid; showing another Card replaces the inspector entry.
	const openOverGrid = (id: CardId) =>
		navigate(`/gallery/${id}`, { state: overGrid });
	const closeInspector = () => void navigate(-1);
	const showInstead = (id: CardId) =>
		navigate(`/gallery/${id}`, { replace: true, state });

	return (
		<div className="fixed inset-0 flex flex-col bg-stone-950 text-stone-100">
			<div
				inert={openId !== undefined}
				className="flex flex-col flex-1 min-h-0"
			>
				<header className="flex items-center justify-between gap-4 px-4 py-3 border-b border-white/10">
					<h1 className="text-3xl" style={{ fontFamily: titleFontFamily }}>
						{strings.gallery}
					</h1>
					<Link to="/" className={`${menuButton} py-2! px-4!`}>
						{strings.mainMenu}
					</Link>
				</header>
				<GalleryGrid
					order={studyOrder}
					language={language}
					onOpen={openOverGrid}
					buttons={buttons.current}
				/>
			</div>
			{openId && (
				<Inspector
					cardId={openId}
					order={studyOrder}
					language={language}
					onClose={closeInspector}
					onShow={showInstead}
				/>
			)}
		</div>
	);
};
