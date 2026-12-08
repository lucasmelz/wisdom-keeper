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
// PROTOTYPE: throwaway Versus turn interface prototype (issue #15), dev only.
const TurnInterfacePrototype = lazy(() =>
	import("./versus/prototype/turn/TurnInterfacePrototype").then((m) => ({
		default: m.TurnInterfacePrototype,
	})),
);
const proto = import.meta.env.DEV
	? new URLSearchParams(location.search).get("prototype")
	: null;
const isPrototype =
	import.meta.env.DEV &&
	new URLSearchParams(location.search).get("prototype") === "versus-board";

createRoot(document.getElementById("root")).render(
	proto === "versus-turn" ? (
		<Suspense fallback={null}>
			<TurnInterfacePrototype />
		</Suspense>
	) : isPrototype ? (
		<Suspense fallback={null}>
			<VersusBoardPrototype />
		</Suspense>
	) : (
		<App />
	),
);
