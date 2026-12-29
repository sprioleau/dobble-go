![Social Card][social-card-url]

# Dobble Go

A shape recognition game for the web based on the popular game [Dobble](https://www.dobblegame.com/en/games/) (aka [Spot it](https://www.spotitgame.com/)).

## 🔗 Links

- 🚀 Deployed at [dobblego.sprioleau.dev][deployed-url]

## Screenshots

![Screenshot][screenshot-url]

## 🎮 Modes

Every mode has four difficulty levels: easy, medium, hard and extreme.

- **Timed**: clear the deck before the clock runs out. Win, and your score can go on the leaderboard.
- **Unlimited**: matches refill a draining clock while the table gets stranger. Two disks become three, then four, with decoys and random attacks.
- **Battle**: two to four players, solo or in teams. Three fast matches launch an attack, and longer combos launch stronger ones. Play against the computer, or share a link and meet in the waiting room.
- **Battle on the same screen**: two players at opposite ends of one phone or tablet, each with a disk facing them. The first to tap the match on their own disk gets the point. At a computer they sit side by side and use the keyboard.
- **Team up on the same screen**: the same two people as teammates, against one or two computers, or against friends online whose screens can hold one or two people as well. Both find the match on their own disk before new disks come.

## 💿 Installation

Clone this repo

```bash
git clone https://github.com/sprioleau/dobble-go.git
```

Install with [pnpm](https://pnpm.io) (Node 22 or newer)

```bash
pnpm install
```

Create `.env.local` with your database connection. A local SQLite file works for development:

```bash
DATABASE_URL=file:local.db
DATABASE_AUTH_TOKEN=
```

Then create the table, seed it and start the development server

```bash
pnpm db:push
pnpm db:seed
pnpm dev
```

### Online battles

Battles between people run on [Convex](https://convex.dev). Everything else works without it, and the "Online" choice in Battle only shows when it's set up. To develop it, keep this running next to `pnpm dev`. The first run signs you in and adds the connection settings to `.env.local`:

```bash
pnpm convex:dev
```

On Vercel, add a production deploy key as `CONVEX_DEPLOY_KEY`. Each production build then deploys the functions in `convex/` first. Setting only `NEXT_PUBLIC_CONVEX_URL` also works, but then you deploy the functions yourself with `npx convex deploy`.

## 🧪 Scripts

| Command          | What it does                                          |
| :--------------- | :---------------------------------------------------- |
| `pnpm dev`       | Start the development server                          |
| `pnpm build`     | Production build (includes a TypeScript 7 type check) |
| `pnpm check`     | Lint and format check with Biome                      |
| `pnpm check:fix` | Apply Biome lint fixes and formatting                 |
| `pnpm assets`    | Rebuild the bundled symbol art after changing symbols |
| `pnpm typecheck` | Type check with `tsc`                                 |
| `pnpm test`      | Unit tests with Vitest                                |
| `pnpm test:e2e`  | End-to-end tests with Playwright (desktop and mobile) |

The test for online battles is skipped unless `NEXT_PUBLIC_CONVEX_URL` is set. The e2e suite builds the app and runs it against a seeded local SQLite database (`e2e.db`), so it needs no remote database. Install the browser once with `pnpm exec playwright install chromium`.

## 🛠 Built With

| Technology            | Used For                      |
| :-------------------- | :---------------------------- |
| TypeScript 7          | -                             |
| Next.js 16 / React 19 | Full-stack development        |
| Vercel                | Hosting                       |
| Drizzle               | Object-relational mapping     |
| Turso                 | Hosted SQLite database        |
| Convex                | Real-time online battles      |
| Zod                   | Schema parsing and validation |
| Biome                 | Linting and formatting        |
| Vitest                | Unit tests                    |
| Playwright            | End-to-end tests              |

## 👨🏾‍💻 Author

**San'Quan Prioleau**

- [Profile][github-url]
- [Website][website]
- [LinkedIn][linkedin]

## 🎗 Support

Issues, and feature requests are welcome!

Give a ⭐️ if you like this project!

<!-- Author Details -->

[github-url]: https://github.com/sprioleau "San'Quan Prioleau on Github"
[website]: https://sprioleau.dev "San'Quan Prioleau's personal website"
[linkedin]: https://www.linkedin.com/in/sanquanprioleau/

<!-- Project Details -->

[deployed-url]: https://dobblego.sprioleau.dev
[social-card-url]: https://dobblego.sprioleau.dev/images/social-card.png "Social Card"
[screenshot-url]: https://dobblego.sprioleau.dev/images/screenshot.png "Screenshot"
