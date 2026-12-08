import { type AxeCore, configureAxe } from "vitest-axe";

// Overlays must have no serious or critical axe violations; minor and
// moderate ones are left to the manual accessibility checklist.
const options: Parameters<typeof configureAxe>[0] & {
	impactLevels: AxeCore.ImpactValue[];
} = { impactLevels: ["serious", "critical"] };

export const axe = configureAxe(options);
