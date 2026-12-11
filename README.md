# Wisdom Keeper

A card game about ancient Greek philosophy, in which players place cards for philosophers, schools of thought and ideas on a board.

## Staging

Every push to `main` is deployed to GitHub Pages once typecheck, tests and build pass:

**https://lucasmelz.github.io/wisdom-keeper/**

Pull requests are checked but never deployed. To redeploy `main` by hand, open the CI workflow in the Actions tab and choose **Run workflow** on `main`.

The site is served from a sub-path (`/wisdom-keeper/`), so the build uses a relative base (`base: './'` in `vite.config.ts`). Reference files in `public/` by relative path (`"assets/sounds/victory.mp3"`), never from the domain root (`"/assets/..."`). `npm test` and `npm run check:dist` enforce this.

## Development

```bash
npm ci
npm run dev        # start the dev server
npm run typecheck  # tsc -b
npm test           # Vitest
npm run build      # production build in dist/
npm run check:dist # after a build: dist/ works from a sub-path
npm run balance    # Computer-vs-Computer balance gates, by hand (not in CI)
```

`npm run balance` plays 2,000 seeded games for each pairing of Computer difficulties and checks them against the six balance gates. It prints the report and saves it to `docs/balance/<date>.md` (and `.json`) with the seeds and rules config it ran with. `npm run balance -- --help` lists its options, such as `--games 200` for a quick run.
