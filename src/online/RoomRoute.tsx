import { useEffect, useState } from "react";
import { useHref, useNavigate, useParams } from "react-router";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { leavingGame } from "../app/LeaveGameGuard";
import { forgetHostedRoom, hostsRoom } from "../app/roomId";
import { useSettings } from "../app/settings";
import { GameTable } from "../versus/GameTable";
import type { HeldUp } from "../versus/HeldUp";
import type { Opponent } from "../versus/strings";
import { RoomStateCard, RoomWaiting } from "./RoomScreens";
import type { RoomNetwork } from "./network";
import {
	type Room,
	type RoomPhase,
	type RoomState,
	createRoom,
	firstState,
} from "./room";
import { roomStrings } from "./strings";

/** Across the table in a Room: a player online. */
const online: Opponent = { kind: "online" };

/** What the page shows before its network is open. */
const beforeNetwork = createStore<RoomState>()(() => firstState);
/** What the page shows when the network's own code doesn't load. */
const noNetwork = createStore<RoomState>()(() => ({
	...firstState,
	phase: "couldNotConnect",
	unreached: "server",
}));

/**
 * One visit to a Room, from opening its network to leaving it, and a way to
 * start over with a new one.
 */
const useRoom = (id: string, openNetwork: () => Promise<RoomNetwork>) => {
	const [room, setRoom] = useState<Room | null>(null);
	const [offline, setOffline] = useState(false);
	const [visit, setVisit] = useState(1);

	// biome-ignore lint/correctness/useExhaustiveDependencies: each `visit` opens the Room anew
	useEffect(() => {
		let left = false;
		let opened: Room | null = null;
		openNetwork().then(
			(network) => {
				if (left) return;
				opened = createRoom({
					roomId: id,
					role: hostsRoom(id) ? "host" : "guest",
					network,
				});
				setRoom(opened);
			},
			() => {
				if (!left) setOffline(true);
			},
		);
		// A phone may have let the connection die while the page was away.
		const onVisible = () => {
			if (document.visibilityState !== "visible" || !opened) return;
			// It may even have given up meanwhile, though nobody was looking.
			const { endReason } = opened.store.getState();
			if (endReason === "opponentLost" || endReason === "roomLost")
				setVisit((last) => last + 1);
			else opened.wake();
		};
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			left = true;
			document.removeEventListener("visibilitychange", onVisible);
			opened?.close();
			setRoom(null);
			setOffline(false);
		};
	}, [id, openNetwork, visit]);

	const state = useStore(room?.store ?? (offline ? noNetwork : beforeNetwork));
	return { room, state, tryAgain: () => setVisit((last) => last + 1) };
};

/** What holds the game up in this phase, as the table shows it. */
const heldUpBy = (
	phase: RoomPhase,
	onKeepWaiting: () => void,
	onEndGame: () => void,
): HeldUp | null => {
	switch (phase) {
		case "reconnecting":
		case "opponentReconnecting":
			return { kind: phase };
		case "opponentDisconnected":
			return { kind: phase, onKeepWaiting, onEndGame };
		case "opponentAwaited":
			return { kind: phase, onEndGame };
		default:
			return null;
	}
};

/**
 * `#/room/:id`: an online Room. The browser that opened it (as `localStorage`
 * remembers) is its Host and shares the link; anyone else who opens the link
 * joins as its Guest. The game starts by itself once both are there, and a
 * refresh on either side resumes it.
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
	const { room, state, tryAgain } = useRoom(id, openNetwork);
	const { phase, table, game, rematch } = state;
	const strings = roomStrings[language];
	const mainMenu = { label: strings.menu, to: "/" };
	/** Leaves for the setup page without asking: the choice is made. */
	const toSetup = () => void navigate("/versus", { state: leavingGame });

	// `key={phase}`: a new card for each state, which focuses its first button.
	switch (phase) {
		case "connecting": {
			const { stillTrying, ...card } = strings.connecting;
			return (
				<RoomStateCard
					key={phase}
					language={language}
					card={state.stillTrying ? { ...card, body: stillTrying } : card}
					secondary={mainMenu}
				/>
			);
		}
		case "joining":
			return (
				<RoomStateCard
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
		case "couldNotConnect": {
			const { cards, playComputer, tryAgain: again } = strings.couldNotConnect;
			return (
				<RoomStateCard
					key={phase}
					language={language}
					card={cards[state.unreached ?? "server"]}
					// The setup page opens with the Computer chosen.
					primary={{ label: playComputer, to: "/versus" }}
					secondary={{ label: again, onClick: tryAgain }}
				/>
			);
		}
		case "roomNotFound":
			return (
				<RoomStateCard
					key={phase}
					language={language}
					card={strings.roomNotFound}
					primary={{ label: strings.roomNotFound.startOwn, to: "/versus" }}
					secondary={mainMenu}
				/>
			);
		case "roomFull":
			return (
				<RoomStateCard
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
		case "ended": {
			const { kicker, title, reasons, newGame } = strings.ended;
			return (
				<RoomStateCard
					key={phase}
					language={language}
					card={{
						kicker,
						title,
						body: state.endReason ? reasons[state.endReason] : undefined,
					}}
					primary={{ label: newGame, to: "/versus" }}
					secondary={mainMenu}
				/>
			);
		}
		case "handedOver":
			return (
				<RoomStateCard
					key={phase}
					language={language}
					card={strings.openElsewhere}
					primary={{
						label: strings.openElsewhere.playHere,
						onClick: tryAgain,
					}}
					secondary={mainMenu}
				/>
			);
		case "playing":
		case "reconnecting":
		case "opponentReconnecting":
		case "opponentDisconnected":
		case "opponentAwaited":
			if (!room || !table)
				// A Guest that refreshed has no table until the Host sends it.
				return (
					<RoomStateCard
						key={phase}
						language={language}
						card={strings.reconnecting}
						secondary={mainMenu}
					/>
				);
			return (
				<GameTable
					// A rematch is a new game on a new table, from its start.
					key={game}
					store={table}
					against={online}
					roomRematch={{ status: rematch, act: room.rematch }}
					held={heldUpBy(phase, room.keepWaiting, toSetup)}
					onChangeSettings={toSetup}
					// Tells the opponent before the page goes, not only once it has.
					onLeaveGame={room.close}
				/>
			);
	}
};

export { RoomRoute };
