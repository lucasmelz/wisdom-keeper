import { createHashRouter } from "react-router";
import { showUnfinishedModes } from "./app/config";
import { appRoutes } from "./app/routes";

/** The app's router: hash URLs, so the static host needs no rewrites. */
export const router = createHashRouter(
	appRoutes({
		showUnfinishedModes,
		historic: async () => ({
			Component: (await import("./scenes/HistoricRoute")).HistoricRoute,
		}),
	}),
);
