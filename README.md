# Wisdom Keeper

A card game about ancient Greek philosophy, in which players place cards for philosophers, schools of thought and ideas on a board.

## Staging

Every push to `main` is deployed to GitHub Pages once typecheck, tests and build pass:

**https://lucasmelz.github.io/wisdom-keeper/**

Pull requests are checked but never deployed. To redeploy `main` by hand, open the CI workflow in the Actions tab and choose **Run workflow** on `main`. That redeploys the live site too.

The site is served from a sub-path (`/wisdom-keeper/`), so the build uses a relative base (`base: './'` in `vite.config.ts`). Reference files in `public/` by relative path (`"assets/sounds/victory.mp3"`), never from the domain root (`"/assets/..."`). `npm test` and `npm run check:dist` enforce this.

## Live site on Hostinger

The same build goes to the live site on Hostinger, from the **Deploy to Hostinger** job, on every push to `main` once typecheck, tests and build pass. Pull requests never deploy. To roll back, revert the commit on `main`. **Re-run jobs** on a failed deploy works for 7 days, while the run's build is kept; after that, use **Run workflow**.

The job copies `dist/` to the server with rsync over SSH, `index.html` last. It never deletes anything: files from earlier deploys stay, so a tab opened before a deploy can still load its lazy chunks. Prune old files by hand, if ever.

Caching is set by two `.htaccess` files, which GitHub Pages ignores:

- `public/.htaccess` serves `index.html` with `no-cache`, so a deploy shows up on the next visit.
- `public/hashed/.htaccess` caches Vite's output folder, `hashed/`, for a year. Every file there has a content hash in its name. Don't put public files in `public/hashed/`: their names have no hash, and `npm run check:dist` fails if one is there.

Files in `public/assets/` keep their names, so they keep the server's default caching.

### Deploy credentials

**The repository is public.** Nothing about the server goes in it, not in code, not in a committed file. The deploy credentials live on the `production` GitHub Environment (Settings → Environments → `production`), which only `main` may deploy to. Only the Deploy to Hostinger job reads them, and it runs no code from the repository or npm.

| On the `production` Environment | Kind | What it is |
|---|---|---|
| `SSH_HOST` | Secret | hPanel → SSH Access: the IP |
| `SSH_PORT` | Secret | hPanel → SSH Access: the port |
| `SSH_USER` | Secret | hPanel → SSH Access: the username |
| `SSH_PRIVATE_KEY` | Secret | The deploy key's private half, the whole file |
| `SSH_KNOWN_HOSTS` | Secret | Hostinger's host key, from `ssh-keyscan` |
| `DEPLOY_PATH` | Variable | The site folder, relative to the SSH home, such as `domains/example.com/public_html` |
| `SITE_URL` | Variable | Optional: the live site's address, shown on each deployment |

To set them up, or to replace the key:

1. Make a deploy key with no passphrase, **outside the repository folder**:
   `ssh-keygen -t ed25519 -N "" -C "wisdom-keeper deploy" -f ~/.ssh/wisdom-keeper-deploy`
2. In hPanel, open the site, then **Advanced → SSH Access**. Turn SSH on, and add the contents of `~/.ssh/wisdom-keeper-deploy.pub` as a new SSH key. Note the IP, port and username.
3. Check the key and find the site folder:
   `ssh -i ~/.ssh/wisdom-keeper-deploy -p <port> <username>@<ip> 'rsync --version | head -1; ls domains/*/public_html/index.html'`
4. Get the host key: `ssh-keyscan -p <port> <ip> 2>/dev/null`. Use the same IP as in `SSH_HOST`.
5. In GitHub, **Settings → Environments → New environment**, named `production`. Under **Deployment branches and tags** choose **Selected branches and tags** and add `main`. Add the five secrets and the variables above. For `SSH_PRIVATE_KEY`, paste the whole of `~/.ssh/wisdom-keeper-deploy`, `BEGIN` and `END` lines included (`pbcopy < ~/.ssh/wisdom-keeper-deploy` on a Mac).
6. Delete the old key in hPanel if you are replacing one.

The key logs in as the whole Hostinger account, not only this site's folder: Hostinger has no SSH users limited to one folder. If it may have leaked, delete it in hPanel at once, then make a new one.

## Development

```bash
npm ci
npm run dev        # start the dev server
npm run typecheck  # tsc -b
npm test           # Vitest
npm run build      # production build in dist/
npm run check:dist # after a build: dist/ works from a sub-path, and caches right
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
