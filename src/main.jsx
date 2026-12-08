import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/fonts.css";
import App from "./App.tsx";

import { Suspense, lazy } from "react";

// PROTOTYPE: throwaway Gallery prototype (issue #9), dev only.
const GalleryPrototype = lazy(() =>
	import("./gallery/prototype/GalleryPrototype").then((m) => ({
		default: m.GalleryPrototype,
	})),
);
const isPrototype =
	import.meta.env.DEV &&
	new URLSearchParams(location.search).get("prototype") === "gallery";

createRoot(document.getElementById("root")).render(
	isPrototype ? (
		<Suspense fallback={null}>
			<GalleryPrototype />
		</Suspense>
	) : (
		<App />
	),
);
