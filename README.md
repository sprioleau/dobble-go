![Social Card][social-card-url]

# Dobble Go

A shape recognition game for the web based on the popular game [Dobble](https://www.dobblegame.com/en/games/) (aka [Spot it](https://www.spotitgame.com/)).

## 🔗 Links

- 🚀 Deployed at [dobblego.sprioleau.dev][deployed-url]

## Screenshots

![Screenshot][screenshot-url]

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

## 🧪 Scripts

| Command          | What it does                                          |
| :--------------- | :---------------------------------------------------- |
| `pnpm dev`       | Start the development server                          |
| `pnpm build`     | Production build (includes a TypeScript 7 type check) |
| `pnpm check`     | Lint and format check with Biome                      |
| `pnpm check:fix` | Apply Biome lint fixes and formatting                 |
| `pnpm typecheck` | Type check with `tsc`                                 |
| `pnpm test`      | Unit tests with Vitest                                |
| `pnpm test:e2e`  | End-to-end tests with Playwright (desktop and mobile) |

The e2e suite builds the app and runs it against a seeded local SQLite database (`e2e.db`), so it needs no remote database. Install the browser once with `pnpm exec playwright install chromium`.

## 🛠 Built With

| Technology            | Used For                      |
| :-------------------- | :---------------------------- |
| TypeScript 7          | -                             |
| Next.js 16 / React 19 | Full-stack development        |
| Vercel                | Hosting                       |
| Drizzle               | Object-relational mapping     |
| Turso                 | Hosted SQLite database        |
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
