// PROTOTYPE tooling: floating variant switcher. Never shown in production builds.
import { useEffect } from "react";

type Props = {
	variants: { key: string; name: string }[];
	current: string;
	onChange: (key: string) => void;
	extra?: React.ReactNode;
};

export function PrototypeSwitcher({
	variants,
	current,
	onChange,
	extra,
}: Props) {
	const i = Math.max(
		0,
		variants.findIndex((v) => v.key === current),
	);
	const go = (d: number) =>
		onChange(variants[(i + d + variants.length) % variants.length].key);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const t = e.target as HTMLElement;
			if (t.closest("input, textarea, [contenteditable]")) return;
			if (e.key === "ArrowLeft") go(-1);
			if (e.key === "ArrowRight") go(1);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});

	if (import.meta.env.PROD) return null;
	return (
		<div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[1000] flex items-center gap-2 rounded-full bg-fuchsia-600 text-white px-2 py-1 shadow-xl font-mono text-xs">
			<button type="button" className="px-2 py-1" onClick={() => go(-1)}>
				←
			</button>
			<span className="whitespace-nowrap">
				{variants[i].key} ({variants[i].name})
			</span>
			<button type="button" className="px-2 py-1" onClick={() => go(1)}>
				→
			</button>
			{extra}
		</div>
	);
}
