// PROTOTYPE, throwaway: "Gallery experience" (issue #9).
// Three structurally different Galleries, switchable via ?variant=A|B|C on the throwaway page
// /?prototype=gallery. Run: npm run prototype:gallery (also served on your LAN, so you can
// open it on a phone). The pill shows FPS so phone performance can be judged with every
// card's 3D text loaded. English only.
import { useEffect, useState } from "react";
import { PrototypeSwitcher } from "../../components/PrototypeSwitcher";
import { VariantA } from "./VariantA";
import { VariantB } from "./VariantB";
import { VariantC } from "./VariantC";

const VARIANTS = [
	{ key: "A", name: "Shelf + inspector", C: VariantA },
	{ key: "B", name: "School carousel", C: VariantB },
	{ key: "C", name: "Timeline map", C: VariantC },
];

function Fps() {
	const [fps, setFps] = useState(0);
	useEffect(() => {
		let frames = 0;
		let last = performance.now();
		let raf = 0;
		const tick = (t: number) => {
			frames++;
			if (t - last >= 1000) {
				setFps(Math.round((frames * 1000) / (t - last)));
				frames = 0;
				last = t;
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	}, []);
	return (
		<span
			className={`ml-2 rounded-full px-2 py-1 tabular-nums ${fps < 30 ? "bg-red-500" : fps < 50 ? "bg-amber-500" : "bg-white/20"}`}
		>
			{fps} fps
		</span>
	);
}

export function GalleryPrototype() {
	const [variant, setVariant] = useState(
		() => new URLSearchParams(location.search).get("variant") ?? "A",
	);
	const change = (k: string) => {
		const p = new URLSearchParams(location.search);
		p.set("variant", k);
		history.replaceState(null, "", `?${p}`);
		setVariant(k);
	};
	const V = (VARIANTS.find((v) => v.key === variant) ?? VARIANTS[0]).C;
	return (
		<div className="w-screen h-[100dvh] overflow-hidden bg-stone-900 text-stone-100">
			<V key={variant} />
			<PrototypeSwitcher
				variants={VARIANTS}
				current={variant}
				onChange={change}
				extra={<Fps />}
			/>
		</div>
	);
}
