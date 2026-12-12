import {
	type LazyRouteFunction,
	Navigate,
	type RouteObject,
} from "react-router";
import type { RoomNetwork } from "../online/network";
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
	/**
	 * Opens a new network for a Room (`#/room/:id`), one per visit: PeerJS in
	 * the app, loaded only then; an in-memory one in tests.
	 */
	roomNetwork: () => Promise<RoomNetwork>;
};

/** Every screen of the app, each with its own hash URL. */
const appRoutes = ({
	showUnfinishedModes,
	historic,
	roomNetwork,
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
				lazy: async () => {
					const { RoomRoute } = await import("../online/RoomRoute");
					return {
						Component: () => <RoomRoute openNetwork={roomNetwork} />,
						handle: { background: null } satisfies ShellHandle,
					};
				},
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
