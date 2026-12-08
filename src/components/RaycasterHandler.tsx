import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { Raycaster, Vector2 } from "three";
import { useGameState } from "../hooks/useGameState";

const RaycasterHandler = () => {
	const { camera, scene, pointer } = useThree();
	const { dragState, hoveredSlot, setHoveredSlot } = useGameState();

	// Create the raycaster and pointer vector only once
	const raycasterRef = useRef(new Raycaster());
	const pointerVectorRef = useRef(new Vector2());

	// Ref to track the last time we updated the hovered slot
	const lastUpdateRef = useRef(0);
	const THROTTLE_MS = 100;

	useFrame(() => {
		if (dragState.isDragging) {
			const now = performance.now();
			if (now - lastUpdateRef.current < THROTTLE_MS) {
				return; // Skip this frame to throttle updates
			}
			lastUpdateRef.current = now;

			// Update the pointer's normalized coordinates
			pointerVectorRef.current.set(pointer.x, pointer.y);

			// Set the raycaster from the camera through the pointer's position
			raycasterRef.current.setFromCamera(pointerVectorRef.current, camera);

			// Find intersections with slots
			const intersections = raycasterRef.current.intersectObjects(
				scene.children,
				true,
			);
			const intersectedSlot = intersections.find(
				(intersection) => intersection.object.userData.isSlot,
			);

			const newHovered = intersectedSlot?.object.userData.name;
			if (hoveredSlot !== newHovered) {
				setHoveredSlot(newHovered);
			}
		}
	});

	return null; // This component doesn't render anything
};

export default RaycasterHandler;
