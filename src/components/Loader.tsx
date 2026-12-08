import { useProgress } from "@react-three/drei";
import React, { useEffect, useState } from "react";

const Loader = ({ onLoadComplete }: { onLoadComplete?: () => void }) => {
	const { progress } = useProgress();
	const [staticAssetsLoaded, setStaticAssetsLoaded] = useState(false);
	const [allAssetsLoaded, setAllAssetsLoaded] = useState(false);

	// Track static assets loading
	useEffect(() => {
		if (document.readyState === "complete") {
			setStaticAssetsLoaded(true);
		} else {
			window.addEventListener("load", () => {
				setStaticAssetsLoaded(true);
			});
		}

		return () => {
			window.removeEventListener("load", () => {
				setStaticAssetsLoaded(true);
			});
		};
	}, []);

	// Check if both 3D and static assets are loaded
	useEffect(() => {
		if (progress === 100 && staticAssetsLoaded) {
			setAllAssetsLoaded(true);
		}
	}, [progress, staticAssetsLoaded]);

	// Trigger completion callback
	useEffect(() => {
		if (allAssetsLoaded) {
			setTimeout(() => {
				onLoadComplete?.();
			}, 2000);
		}
	}, [allAssetsLoaded, onLoadComplete]);

	return (
		<div className="absolute top-0 left-0 z-10">
			<div className="w-screen h-screen flex flex-col items-center justify-center gap-5">
				<div className="w-[300px] h-[10px] bg-white/20 rounded-full overflow-hidden">
					<div
						className="h-full bg-white transition-all duration-300 ease-in-out"
						style={{ width: `${progress}%` }}
					/>
				</div>
				<p className="text-white text-lg tracking-wider drop-shadow-lg">
					Loading... {Math.round(progress)}%
					{progress === 100 && !staticAssetsLoaded && " (Finalizing...)"}
				</p>
			</div>
		</div>
	);
};

// Rendered as the Canvas's Suspense fallback: tells the DOM side to show the
// Loader while the scene is still loading. The Loader itself lives outside the
// Canvas because drei's <Html> loses its content when mounted as a fallback
// under @react-three/fiber 9.
const SceneSuspended = ({
	onSuspendedChange,
}: { onSuspendedChange: (suspended: boolean) => void }) => {
	useEffect(() => {
		onSuspendedChange(true);
		return () => onSuspendedChange(false);
	}, [onSuspendedChange]);

	return null;
};

// Rendered inside the Canvas's Suspense boundary: it mounts only once every
// 3D asset has loaded, at once when they are already cached, and then tells
// the DOM side the scene is ready.
const SceneReady = ({ onReady }: { onReady: () => void }) => {
	useEffect(() => {
		onReady();
	}, [onReady]);

	return null;
};

export { Loader, SceneReady, SceneSuspended };
