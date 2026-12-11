import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { type CardId, type Language, cardTexts } from "../cards";
import { Card } from "../shared/Card";
import { useCardDisplay } from "../shared/useCardDisplay";

const Enlarged = ({ id }: { id: CardId }) => {
	const display = useCardDisplay(id);
	return <Card {...display} />;
};

/**
 * A face-up Card shown large over the table, so its description can be
 * read. It lets the pointer through, so moving off the Card puts it back.
 */
const EnlargedCard = ({
	id,
	language,
}: {
	id: CardId;
	language: Language;
}) => {
	const text = cardTexts[language][id];
	return (
		<figure
			aria-label={text?.name}
			className="m-0 absolute inset-0 z-30 pointer-events-none flex items-center justify-center"
		>
			<div className="h-[78%] aspect-[2/3]">
				{/* A near plane of 2 keeps the Card's back from showing through. */}
				<Canvas
					dpr={[1, 2]}
					// Lets the pointer through to the table, which R3F's own
					// wrapper would otherwise catch.
					style={{ pointerEvents: "none" }}
					camera={{ position: [0, 0, 15], fov: 32, near: 2, far: 50 }}
				>
					<ambientLight intensity={1.6} />
					<directionalLight position={[5, 10, 20]} intensity={1.2} />
					<Suspense fallback={null}>
						<Enlarged id={id} />
					</Suspense>
				</Canvas>
			</div>
			<figcaption className="sr-only">{text?.description}</figcaption>
		</figure>
	);
};

export { EnlargedCard };
