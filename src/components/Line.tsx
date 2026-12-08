import { Line } from "@react-three/drei";
import React, { useRef, useEffect, useState } from "react";
import * as THREE from "three";

const AnimatedLine = ({ points, isActive, width = 2 }) => {
	const lineRef = useRef(null);
	const [color, setColor] = useState(new THREE.Color("grey"));

	useEffect(() => {
		if (isActive) {
			let progress = 0;
			const interval = setInterval(() => {
				progress += 0.05;
				if (progress >= 1) {
					clearInterval(interval);
					setColor(new THREE.Color("green"));
					return;
				}
				const newColor = new THREE.Color().lerpColors(
					new THREE.Color("grey"),
					new THREE.Color("green"),
					progress,
				);
				setColor(newColor);
			}, 100);
			return () => clearInterval(interval);
		}
	}, [isActive]);

	return <Line ref={lineRef} points={points} lineWidth={width} color={color} />;
};

export default AnimatedLine;
