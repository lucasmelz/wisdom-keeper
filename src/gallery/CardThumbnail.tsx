import { titleFontFamily } from "../app/styles";
import type { CardId } from "../cards";
import { useCardDisplay } from "../shared/useCardDisplay";

// Where things sit on the 3D Card (5 × 7.5 world units, see shared/Card.tsx),
// as fractions of its width, so the miniature keeps the same layout at any
// size. Text sizes are in `cqw`, hundredths of the miniature's width.

/**
 * A small, flat stand-in for a Card in HTML: its background, title, picture
 * and description, laid out as on the Card. Decorative: the Card's name is
 * always written beside it.
 */
export const CardThumbnail = ({
	id,
	className = "",
}: {
	id: CardId;
	className?: string;
}) => {
	const { title, description, image, background, fontColor } =
		useCardDisplay(id);
	return (
		<span
			aria-hidden
			className={`@container relative block shrink-0 overflow-hidden rounded-[3px] bg-cover bg-center aspect-[2/3] ${className}`}
			style={{
				backgroundImage: `url("${background}")`,
				color: fontColor ?? "white",
			}}
		>
			{/* Title: 0.4 high, centred 0.65 below the top, at most 4 wide. */}
			<span
				className="absolute inset-x-[10%] top-[8.7%] -translate-y-1/2 text-center text-[8cqw] leading-[1.1] line-clamp-2"
				style={{ fontFamily: titleFontFamily }}
			>
				{title}
			</span>
			{/* Picture: 3.6 × 2.7, centred 1.1 above the middle. */}
			<img
				src={image}
				alt=""
				loading="lazy"
				className="absolute left-[14%] top-[17.3%] w-[72%] aspect-[4/3] object-cover"
			/>
			{/* Description: 0.35 high, centred 1.8 below the middle, at most 4.2 wide. */}
			<span className="absolute inset-x-[8%] top-[74%] -translate-y-1/2 text-center text-[7cqw] leading-[1.2] font-medium font-['DM_Sans_Variable',system-ui,sans-serif]">
				{description}
			</span>
		</span>
	);
};
