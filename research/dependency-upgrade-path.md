# Dependency upgrade path: React 19, react-three-fiber 9, drei 10

Research for [#17](https://github.com/lucasmelz/wisdom-keeper/issues/17). Gathered 2026-12-08. These are facts only. The choice is made in [#18](https://github.com/lucasmelz/wisdom-keeper/issues/18).

Version and peer-range data comes from the npm registry (`npm view <pkg>@<ver> peerDependencies dependencies engines`) unless a different source is named.

## 1. Current versus latest, and what each one requires

| Package | Repo today | Latest (2026-12-08) | Peer requirement of latest |
|---|---|---|---|
| react / react-dom | ^18.3.1 | 19.3.1 | — |
| @react-three/fiber | ^8.17.14 | 9.8.2 | `react`/`react-dom` `>=19 <19.4`, `three >=0.156` |
| @react-three/drei | ^9.121.5 | 10.7.9 | `react ^19`, `react-dom ^19`, `@react-three/fiber ^9.0.0`, `three >=0.159` |
| three | ^0.171.0 | 0.187.0 | — |
| leva | ^0.9.35 | 0.10.1 | `react ^18 \|\| ^19` |
| react-spring (meta) | ^9.7.5 | 10.0.4 | `react ^16.8 \|\| … \|\| ^19` |
| @react-spring/three | (comes in through react-spring and drei 9) | 10.1.2 | `react … \|\| ^19`, `@react-three/fiber >=6.0` |
| react-use-gesture | ^9.1.3 | 9.1.3 (final) | `react >=16.8.0`. **npm marks it deprecated:** "no longer maintained. Please use @use-gesture/react instead" |
| @use-gesture/react | — | 10.3.1 | `react >=16.8.0` |
| zustand | ^5.0.2 | 5.1.0 | `react >=18` (optional) |
| react-hot-toast | ^2.5.1 | 2.6.1 | `react >=16` |
| vite | ^6.0.1 | 8.4.2 | Node `^20.19 \|\| >=22.12` |
| @vitejs/plugin-react | ^4.3.4 | 6.3.1 | `vite ^8`. 5.2.x accepts `vite ^4…^8` |
| @tailwindcss/vite | ^4.0.5 | 4.3.5 | `vite ^5.2 \|\| ^6 \|\| ^7 \|\| ^8` |
| typescript | ^5.7.2 | 7.0.2 | — |
| @types/react | ^18.3.12 | 19.3.3 | — |

Release dates (npm `time`): fiber 9.0.0 and drei 10.0.0 on 2025-02-19, React 19.0.0 on 2024-12-05, leva 0.10.0 on 2025-01-22, react-spring 10.0.0 on 2025-05-14, react-router 8.0.0 on 2026-06-17. Vite 8 went stable on 2026-03-12 ([Vite 8 announcement](https://vite.dev/blog/announcing-vite8)) and TypeScript 7.0 on 2026-07-08 ([TS 7 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)).

### Required pairings

- **fiber 8 ↔ React 18, fiber 9 ↔ React 19.** fiber 9.0.0 peers `react ^19.0.0`. The latest 9.8.2 caps React at `<19.4`.
- **drei 9 ↔ fiber 8 / React 18, drei 10 ↔ fiber 9 / React 19.** drei 9.121.5 peers `react ^18`, `@react-three/fiber ^8`. drei 10 peers `react ^19`, `@react-three/fiber ^9`. React, fiber and drei have to move together in one step.
- **three:** drei 10 needs `>=0.159` and fiber 9 needs `>=0.156`. The current 0.171 already meets both.
- **drei 9 depends on `@react-spring/three ~9.7.5`**, which peers `react …^18` (no 19). drei 10 no longer depends on react-spring.
- **Vite 8 ↔ @vitejs/plugin-react 6** (6.x peers `vite ^8`). The Vite 8 announcement says plugin-react v5 also works on Vite 8, so Vite can be upgraded before the plugin. Vite 8 replaces esbuild and Rollup with Rolldown and Oxc, and includes a compatibility layer for existing `esbuild`/`rollupOptions` config.
- **TypeScript 7** is the native Go port. It changes defaults (`strict: true`, `module: esnext`, `types: []`, `noUncheckedSideEffectImports: true`) and makes `baseUrl`, `moduleResolution: node/node10`, `target: es5` and others into hard errors. TS 6.0 is the bridge release: code that compiles cleanly on 6.0 should compile the same on 7.0, and `@typescript/typescript6` lets the two be installed side by side. TS 7.0 has no programmatic API yet (planned for 7.1), which matters for tools that embed `tsc`. ([TS 7 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/))

## 2. Which libraries block React 19

| Library | Works with React 19? | Notes |
|---|---|---|
| @react-three/fiber 8 / drei 9 | **No** (peer `^18`) | Must move to fiber 9 / drei 10 |
| react-spring 9.7.5 (meta and `@react-spring/three`/`web` 9.7.x) | **No** (peer `^16.8 \|\| ^17 \|\| ^18`) | react-spring 10 adds `^19`. Its [v10.0.0 release](https://github.com/pmndrs/react-spring/releases/tag/v10.0.0) lists "react 19 support" as the only breaking change |
| leva 0.9.35 | Peer is `>=16.8.0`, so it installs | 0.10.x states `^18 \|\| ^19` explicitly. Both bundle their own `zustand ^3.6.9`. **leva is not imported anywhere in `src/`.** |
| react-use-gesture 9.1.3 | Peer is `>=16.8.0`, so it installs | Deprecated and unmaintained. The replacement is `@use-gesture/react` 10 (peer `>=16.8.0`), which drei 9 and 10 already depend on |
| zustand 5, react-hot-toast 2 | Yes | — |
| react-router v7 | Yes | 7.18.7 peers `react >=18`, `react-dom >=18`, Node `>=20` |
| react-router v8 (current major) | **Requires** React 19 | 8.5.3 peers `react >=19.2.7`, `@types/react >=19.2.0`, Node `>=22.22.0` |
| peerjs 1.5.5 | Not relevant | No peerDependencies and no React dependency. Runtime deps are `@msgpack/msgpack`, `eventemitter3`, `peerjs-js-binarypack` and `webrtc-adapter`. Engine is Node `>=14` |

Note that `react-spring` (the meta package) is just `export * from "@react-spring/web"` (checked at `unpkg.com/react-spring@10.0.4/dist/react-spring.legacy-esm.js`). v1 imports `animated` from `react-spring` and uses it on R3F elements (`animated.group`, `animated("group")`), so it uses the **web** target inside the Canvas, not `@react-spring/three`. This works today, but the documented target for R3F is `@react-spring/three`.

## 3. Breaking changes that touch v1 code

Method: I grepped `src/` for imports and for the APIs each migration guide names. v1 has **no `tsconfig.json`** and no `tsc` step (`npm run build` is `vite build`, which strips types without checking them). So type-level breaks below are latent: they only show up once type-checking is added.

### React 19 ([upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide))

- `ReactDOM.render`, string refs, `propTypes`, `defaultProps` on function components, legacy context, `react-dom/test-utils`: **none used.** `src/main.jsx` already uses `createRoot`.
- **`useRef` requires an argument (types):** `src/components/YearsDiffAnimation.tsx:10` `useRef<NodeJS.Timeout>()` must become `useRef<NodeJS.Timeout | undefined>(undefined)`. Other `useRef` calls already pass an argument. `Line.tsx:6` `useRef(null)` is typed `RefObject<null>`, which may need a type parameter.
- **Global `JSX` namespace removed (types):** no `JSX.` references in `src/`.
- **Ref callbacks must not implicitly return:** no ref callbacks found.
- **`React.FC` usage** (`Board`, `AnimatedCard`, `Triangle`, `CardPopupOverlay`, `PenaltyParagraph`) still works in React 19.
- **Codemods:** `npx codemod@latest react/19/migration-recipe` (runtime) and `npx types-react-codemod@latest preset-19` (types).

### @react-three/fiber 9 ([v9 migration guide](https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide))

- `Props`→`CanvasProps`, `MeshProps`/`Object3DNode`/`Node` removed in favour of `ThreeElements['mesh']`/`ThreeElement<T>`, and custom elements now augment `ThreeElements`: **not used** (v1 imports only `Canvas`, `ThreeEvent`, `useFrame`, `useThree`).
- **`gl` prop callback** now receives constructor params: v1 uses only the object form (`GameScene.tsx:256` `gl={{ antialias: true, alpha: true }}`), which is **unaffected**.
- **Automatic sRGB conversion of texture props removed:** this **may touch** v1. `useTexture` results are passed as `map` in `Card.tsx` (lines 64 and 87) and `Board.tsx` (lines 126 and 271). Check the colours visually after upgrading, and set `texture.colorSpace = SRGBColorSpace` if they look washed out.
- **StrictMode inherited from react-dom:** v1 has no `<StrictMode>`.
- **`act` now comes from `react`:** relevant only for tests.
- **Suspense/`args` behaviour changes:** Suspense and side-effect handling changed, and swapping `args` is handled more reliably. v1 uses `args` on `RoundedBox`/geometries/`bufferAttribute` (Triangle.tsx:40) and `<primitive>` in `Scenario.tsx`. These are not API breaks.
- **`AnimatedCard.tsx`** casts `dragBindings()` to `AnimatedProps<AnimatedComponent<"group">>`, a react-spring web type applied to an R3F element. Expect type churn there once type-checking is added.

### drei 10 ([v10.0.0 release](https://github.com/pmndrs/drei/releases/tag/v10.0.0))

- The release notes list only "React 19 support" as breaking.
- Every drei export v1 uses still exists in 10.7.9 (checked against `core/index.d.ts` and `web/index.d.ts` on unpkg): `OrbitControls`, `RoundedBox`, `Text`, `useTexture`, `Html`, `useProgress`, `Environment`, `useEnvironment`, `useFBX`, `Line`.
- Unrelated to the upgrade: `Card.tsx:31-34` calls `useTexture` conditionally inside a ternary, which breaks the Rules of Hooks.

### react-spring 10

- The only breaking change listed is React 19 support. v1 uses `animated`, `useSpring`, `useSpringRef`, `useChain` and types `AnimatedComponent`/`AnimatedProps`.

### react-use-gesture 9 → @use-gesture/react 10 ([CHANGELOG](https://github.com/pmndrs/use-gesture/blob/main/packages/react/CHANGELOG.md))

- 10.0.0 breaking changes: `domTarget`→`target`, `initial`→`from`, `bounds`/`from` now relative to `offset`, `velocity`/`distance` are now vectors, and `vxvy`/`previous`/`vdva` removed.
- v1 has a single call, `AnimatedCard.tsx:117` `useDrag(({ xy: [x, y], first, last, event }) => …)`. It uses `xy`, `first`, `last` and `event`, and none of those are in the breaking list. The migration is a package rename plus an import change.

### Vite 6 → 8, TypeScript 5.7 → 6/7

- `vite.config.js` would need `@vitejs/plugin-react` ≥5.2 (or 6 for Vite 8). `@tailwindcss/vite` 4.3 accepts Vite 8.
- Node floor: Vite 8 needs `^20.19 || >=22.12`. Vitest 5 needs `^22.12 || ^24 || >=26`. react-router 8 needs `>=22.22`.
- TS: there is no existing tsconfig, so nothing breaks. A new one has to follow TS 7 rules: no `baseUrl`, use `moduleResolution: bundler`, and `strict` is on by default.

## 4. Test runner options (Vite + TS, a pure `src/engine/`, plus some React components)

`src/engine/` does not exist yet (planned for v2).

| Option | Version | Fit |
|---|---|---|
| **Vitest** (node env) | 5.1.2, peers `vite ^6.4 \|\| ^7 \|\| ^8` | Reuses the Vite config and transforms and has native TS and ESM support. The pure engine runs under `environment: 'node'` |
| Vitest + **jsdom** / **happy-dom** + **@testing-library/react** 16.3.3 | jsdom 31.0.1, happy-dom 21.0.4; RTL peers React `^18 \|\| ^19` | DOM component tests (overlays, popups). Neither provides WebGL, so `<Canvas>` scenes can't render there |
| **Vitest browser mode** ([docs](https://vitest.dev/guide/browser/)) | `@vitest/browser-playwright` 5.1.2 | Runs tests in a real browser (Playwright: Chromium, Firefox, WebKit). The `projects` option can split node (engine) and browser (components) projects in one run |
| **@react-three/test-renderer** | 9.1.1, peers React `^19`, fiber `>=9` | Renders an R3F scene graph without WebGL, for testing the 3D component tree. The v9 line needs React 19 |
| **Playwright Test** (`@playwright/test`) | 1.65.2, Node `>=20` | End-to-end tests against the running app, including real WebGL and multi-tab peer flows. Separate from unit tests |
| **Jest** | 30.5.2 | Doesn't use Vite's pipeline. TS/ESM need a separate transform (ts-jest/babel/swc) on top of the Vite config |
| **node:test** (built in) | Node 22+ | Zero dependencies for the pure engine. Has no Vite transforms and no component-testing story |

## Sources

- npm registry metadata via `npm view` (versions, peerDependencies, dependencies, engines, deprecation, release times), 2026-12-08
- https://react.dev/blog/2024/04/25/react-19-upgrade-guide
- https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide
- https://github.com/pmndrs/drei/releases/tag/v10.0.0
- https://github.com/pmndrs/react-spring/releases/tag/v10.0.0
- https://github.com/pmndrs/use-gesture/blob/main/packages/react/CHANGELOG.md
- https://vite.dev/blog/announcing-vite8
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- https://vitest.dev/guide/browser/
- unpkg file listings: `@react-three/drei@10.7.9/{core,web}/index.d.ts`, `react-spring@10.0.4/dist/react-spring.legacy-esm.js`
- Repo grep of `src/` at commit 8737f02
