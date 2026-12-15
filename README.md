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

## Online Rooms and the TURN relay

Rooms run from browser to browser over PeerJS, with no server of our own. Two browsers find each other through the public PeerJS server and free STUN servers. Some networks block direct connections; those Rooms go through [Metered](https://www.metered.ca)'s free TURN relay when it is set up, and fail with "We couldn't reach your friend" when it isn't.

The relay is set by two values at build time:

| GitHub repository variable | Locally, in `.env.local` | What it is |
|---|---|---|
| `METERED_DOMAIN` | `VITE_METERED_DOMAIN` | The Metered app's domain, such as `example.metered.live` |
| `METERED_API_KEY` | `VITE_METERED_API_KEY` | The **API key of one TURN credential** |

**Both values are public.** They are built into the site's JavaScript, where anyone can read them. The credential's API key only opens that one relay: the worst anyone can do with it is use up its free quota, and then Rooms fall back to STUN. To revoke it, delete the credential in Metered and make a new one.

- Never use the account's **Secret key** here, or any other secret: every `VITE_` variable is published with the site.
- Keep the Metered account on the free plan with no payment method, so running out of quota can never cost anything.
- `.env*` files are ignored by git. Don't commit the values.

Every timeout of a Room's connection is in `src/online/peer/config.ts`.
