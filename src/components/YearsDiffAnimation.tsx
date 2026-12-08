import React, { useEffect, useState, useRef, useMemo } from "react";
import { animated, useSpring } from "react-spring";
import { useSettings } from "../app/settings";
import { useGameState } from "../hooks/useGameState";

const YearsChangeIndicator = () => {
	const { decrementYearBy } = useGameState();
	const soundEffects = useSettings((settings) => settings.soundEffects);
	const [previousValue, setPreviousValue] = useState(decrementYearBy);
	const [difference, setDifference] = useState<number | null>(null);
	const [isVisible, setIsVisible] = useState(false);
	const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

	const connectionSound = useMemo(
		() => new Audio("assets/sounds/connection.mp3"),
		[],
	);

	const failureSound = useMemo(
		() => new Audio("assets/sounds/failure.mp3"),
		[],
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
	useEffect(() => {
		const currentValue = decrementYearBy;
		const newDifference = currentValue - previousValue;

		if (newDifference !== 0) {
			setDifference(newDifference);
			setIsVisible(true);
			setPreviousValue(currentValue);

			if (soundEffects) {
				if (newDifference < 0) {
					connectionSound.play();
				} else {
					failureSound.play();
				}
			}

			// Clear existing timeout
			if (timeoutRef.current) clearTimeout(timeoutRef.current);

			// Hide after 2 seconds
			timeoutRef.current = setTimeout(() => {
				setIsVisible(false);
			}, 2000);
		}
	}, [decrementYearBy]);

	const animation = useSpring({
		opacity: isVisible ? 1 : 0,
		transform: isVisible ? "translateY(0px)" : "translateY(-20px)",
		config: { tension: 200, friction: 20 },
		onRest: () => {
			if (!isVisible) setDifference(null);
		},
	});

	if (difference === null) return null;

	const isLoss = difference > 0;
	const text = `${isLoss ? "+" : ""}${difference}`;

	return (
		<animated.div
			style={animation}
			className="flex items-center justify-center pointer-events-none"
		>
			<span
				className={`text-3xl font-bold ${
					isLoss ? "text-red-600" : "text-green-600"
				} drop-shadow-lg`}
			>
				{text}
			</span>
		</animated.div>
	);
};

export { YearsChangeIndicator };
