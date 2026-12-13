import { useEffect, useState } from "react";
import { useHref, useNavigate, useParams } from "react-router";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { leavingGame } from "../app/LeaveGameGuard";
import { forgetHostedRoom, hostsRoom } from "../app/roomId";
import { useSettings } from "../app/settings";
import { GameTable } from "../versus/GameTable";
import type { Opponent } from "../versus/strings";
import { RoomStateCard, RoomWaiting } from "./RoomScreens";
import type { RoomNetwork } from "./network";
import { type Room, type RoomState, createRoom } from "./room";
import { roomStrings } from "./strings";

/** Across the table in a Room: a player online. */
const online: Opponent = { kind: "online" };

/** What the page shows before its network is open. */
const beforeNetwork = createStore<RoomState>()(() => ({
	role: "guest",
	phase: "connecting",
	table: null,
	game: 0,
	rematch: "none",
}));

/**
 * `#/room/:id`: an online Room. The browser that opened it (as `localStorage`
 * remembers) is its Host and shares the link; anyone else who opens the link
 * joins as its Guest. The game starts by itself once both are there.
 */
const RoomRoute = ({
	openNetwork,
}: {
	/** Opens this visit's network: PeerJS in the app. */
	openNetwork: () => Promise<RoomNetwork>;
}) => {
	const { id = "" } = useParams();
	const language = useSettings((settings) => settings.language);
	const navigate = useNavigate();
	const href = useHref(`/room/${id}`);
	const [room, setRoom] = useState<Room | null>(null);

	useEffect(() => {
		let left = false;
		let opened: Room | null = null;
		void openNetwork().then((network) => {
			if (left) {
				network.close();
				return;
			}
			opened = createRoom({
				roomId: id,
				role: hostsRoom(id) ? "host" : "guest",
				network,
			});
			setRoom(opened);
		});
		return () => {
			left = true;
			opened?.close();
			setRoom(null);
		};
	}, [id, openNetwork]);

	const { phase, table, game, rematch } = useStore(
		room?.store ?? beforeNetwork,
	);
	const strings = roomStrings[language];
	const mainMenu = { label: strings.menu, to: "/" };

	switch (phase) {
		case "connecting":
			return (
				<RoomStateCard
					// A new card for each state, which focuses its first button.
					key={phase}
					language={language}
					card={strings.connecting}
					secondary={mainMenu}
				/>
			);
		case "joining":
			return (
				<RoomStateCard
					// A new card for each state, which focuses its first button.
					key={phase}
					language={language}
					card={strings.joining}
					secondary={mainMenu}
				/>
			);
		case "waiting":
			return (
				<RoomWaiting
					language={language}
					link={new URL(href, window.location.href).href}
					onClose={() => {
						forgetHostedRoom(id);
						void navigate("/");
					}}
				/>
			);
		case "roomFull":
			return (
				<RoomStateCard
					// A new card for each state, which focuses its first button.
					key={phase}
					language={language}
					card={strings.roomFull}
					primary={{ label: strings.roomFull.startOwn, to: "/versus" }}
					secondary={mainMenu}
				/>
			);
		case "versionsDiffer":
			return (
				<RoomStateCard
					// A new card for each state, which focuses its first button.
					key={phase}
					language={language}
					card={strings.versionsDiffer}
					primary={{
						label: strings.versionsDiffer.refresh,
						onClick: () => window.location.reload(),
					}}
					secondary={mainMenu}
				/>
			);
		case "playing":
			return (
				table && (
					<GameTable
						// A rematch is a new game on a new table, from its start.
						key={game}
						store={table}
						against={online}
						roomRematch={
							room ? { status: rematch, act: room.rematch } : undefined
						}
						onChangeSettings={() =>
							void navigate("/versus", { state: leavingGame })
						}
					/>
				)
			);
	}
};

export { RoomRoute };
