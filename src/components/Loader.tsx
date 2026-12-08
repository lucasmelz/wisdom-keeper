import { Html, useProgress } from "@react-three/drei";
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
		<Html fullscreen>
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
		</Html>
	);
};

export { Loader };
