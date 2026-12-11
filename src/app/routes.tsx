import {
	type LazyRouteFunction,
	Navigate,
	type RouteObject,
} from "react-router";
import { AppLayout, type ShellHandle } from "./AppLayout";
import { StartMenu } from "./StartMenu";

type AppOptions = {
	/** The mode-visibility flag: show the unfinished modes on the start menu. */
	showUnfinishedModes: boolean;
	/**
	 * Loads Historic mode (`#/historic`). It is v1 code, checked loosely, so it
	 * is plugged in from outside this strict folder.
	 */
	historic: LazyRouteFunction<RouteObject>;
};

/** Every screen of the app, each with its own hash URL. */
const appRoutes = ({
	showUnfinishedModes,
	historic,
}: AppOptions): RouteObject[] => [
	{
		path: "/",
		Component: AppLayout,
		children: [
			{
				index: true,
				element: <StartMenu showUnfinishedModes={showUnfinishedModes} />,
			},
			{ path: "historic", lazy: historic },
			{
				path: "versus",
				lazy: async () => ({
					Component: (await import("../versus/VersusRoute")).VersusRoute,
					handle: { background: null } satisfies ShellHandle,
				}),
			},
			{
				path: "room/:id",
				lazy: async () => ({
					Component: (await import("../online/RoomRoute")).RoomRoute,
				}),
			},
			{
				path: "gallery/:cardId?",
				lazy: async () => ({
					Component: (await import("../gallery/GalleryRoute")).GalleryRoute,
					handle: { background: null } satisfies ShellHandle,
				}),
			},
			{ path: "*", element: <Navigate to="/" replace /> },
		],
	},
];

export { appRoutes };
