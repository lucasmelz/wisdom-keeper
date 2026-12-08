import { Canvas } from "@react-three/fiber";
// biome-ignore lint/style/useImportType: <explanation>
import React, { Suspense } from "react";
import { useGameState } from "../hooks/useGameState";
import { Card } from "../shared/Card";

export const CardPopupOverlay: React.FC = () => {
	const { cardPopupState, hideCardPopup } = useGameState();
	const { show, card, backgroundImage } = cardPopupState;

	if (!show || !card) return null;

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents: <explanation>
		<div
			className="fixed inset-0 z-50 flex items-center justify-center"
			style={{ backgroundColor: "rgba(0, 0, 0, 0.75)" }}
			onClick={hideCardPopup}
		>
			{/* Canvas container with fixed dimensions */}
			<div className="relative" style={{ width: "600px", height: "800px" }}>
				{/* 3D Canvas to render the actual Card component */}
				<Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
					<ambientLight intensity={2.5} />
					<directionalLight position={[5, 5, 5]} intensity={1} />

					<Suspense fallback={null}>
						{/* Larger scale for better visibility in the popup */}
						<group position={[0, 0, -50]} scale={5}>
							<Card
								title={card.name}
								description={card.description}
								image={card.image}
								background={backgroundImage}
								fontColor={card.fontColor}
							/>
						</group>
					</Suspense>
				</Canvas>
			</div>
		</div>
	);
};
