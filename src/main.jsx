import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/fonts.css";
import App from "./App.tsx";

import { lazy, Suspense } from "react";

// PROTOTYPE: throwaway Versus board prototype (issue #8), dev only.
const VersusBoardPrototype = lazy(() =>
	import("./versus/prototype/VersusBoardPrototype").then((m) => ({
		default: m.VersusBoardPrototype,
	})),
);
const isPrototype =
	import.meta.env.DEV &&
	new URLSearchParams(location.search).get("prototype") === "versus-board";

createRoot(document.getElementById("root")).render(
	isPrototype ? (
		<Suspense fallback={null}>
			<VersusBoardPrototype />
		</Suspense>
	) : (
		<App />
	),
);
