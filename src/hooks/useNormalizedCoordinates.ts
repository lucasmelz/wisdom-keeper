import { useThree } from "@react-three/fiber";
import * as THREE from "three";

// Custom hook to get normalized coordinates
export const useNormalizedCoordinates = () => {
	const { camera } = useThree();

	// Create a reference coordinate system based on initial camera position
	const initialCameraPosition = new THREE.Vector3(
		3.7177971052479184,
		1.7101301043711707,
		2.8728800375813655,
	);

	const initialCameraRotation = new THREE.Euler(
		-0.5479674497663398,
		0.8363035335705314,
		0.4253092644070694,
	);

	// Function to transform world coordinates to normalized coordinates
	const worldToNormalized = (worldPos) => {
		const normalizedPos = worldPos.clone();
		normalizedPos.sub(initialCameraPosition);
		return normalizedPos;
	};

	// Function to transform normalized coordinates to world coordinates
	const normalizedToWorld = (normalizedPos) => {
		const worldPos = normalizedPos.clone();
		worldPos.add(initialCameraPosition);
		return worldPos;
	};

	return {
		worldToNormalized,
		normalizedToWorld,
		initialCameraPosition,
		initialCameraRotation,
	};
};
