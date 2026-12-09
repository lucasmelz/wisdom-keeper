import type { CardId } from "../cards";
import { useCardDisplay } from "../shared/useCardDisplay";

/**
 * A small, flat stand-in for a Card in HTML: its background and picture, laid
 * out as on the Card. Decorative: the Card's name is always written beside it.
 */
export const CardThumbnail = ({
	id,
	className = "",
}: {
	id: CardId;
	className?: string;
}) => {
	const { image, background } = useCardDisplay(id);
	return (
		<span
			aria-hidden
			className={`relative block shrink-0 overflow-hidden rounded-[3px] bg-cover bg-center aspect-[2/3] ${className}`}
			style={{ backgroundImage: `url("${background}")` }}
		>
			<img
				src={image}
				alt=""
				loading="lazy"
				className="absolute left-[14%] top-[17%] w-[72%] aspect-[4/3] object-cover"
			/>
		</span>
	);
};
