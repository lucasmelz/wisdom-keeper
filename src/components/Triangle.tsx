import { Canvas, type ThreeEvent } from "@react-three/fiber";
// biome-ignore lint/style/useImportType: <explanation>
import React from "react";
import { useMemo } from "react";
import { DoubleSide, type Vector3 } from "three";

type TriangleProps = {
	vertices: Vector3[];
	onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
	onPointerUp: (e: ThreeEvent<PointerEvent>) => void;
};

const Triangle: React.FC<TriangleProps> = ({
	vertices,
	onPointerDown,
	onPointerUp,
}: TriangleProps) => {
	const [hovered, setHovered] = React.useState(false);

	const f32array = useMemo(
		() =>
			Float32Array.from(
				new Array(vertices.length)
					.fill(undefined)
					.flatMap((item, index) => vertices[index].toArray()),
			),
		[vertices],
	);

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents:
		<mesh
			position={[0, 0, 0]}
			onPointerOver={() => setHovered(true)}
			onPointerOut={() => setHovered(false)}
			onPointerDown={(e) => onPointerDown(e)}
			onPointerUp={onPointerUp}
		>
			<bufferGeometry attach="geometry">
				<bufferAttribute attach="attributes-position" args={[f32array, 3]} />
			</bufferGeometry>
			<meshBasicMaterial
				attach="material"
				color={hovered ? "#713200" : "#964708"}
				wireframe={false}
				side={DoubleSide}
			/>
		</mesh>
	);
};

export { Triangle };
