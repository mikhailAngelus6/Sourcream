# Sourcream

Sourcream is an anime catalog and streaming app powered by Express.js, EJS, Tailwind CSS, and Electron (Windows & Linux). Catalog metadata is fetched from external providers directly from the app; optional account, watchlist, and viewing progress features use PostgreSQL.

## Desktop setup (Windows & Linux)

1. Install Node.js and dependencies with `npm install` (or `pnpm install`).
2. Run the desktop app locally:

```bash
npm run desktop
```

3. Build installers:

```bash
# Linux (.AppImage & .deb)
npm run build:desktop:linux

# Windows (.exe NSIS installer & portable)
npm run build:desktop:win

# Both Linux and Windows
npm run build:desktop:all
```

Build outputs are saved in `dist/`.

The desktop app starts the Express server internally on `127.0.0.1` with a dynamic free port, stores local chat history in the OS user data folder (`chat.json`), and renders the exact same EJS/CSS/JS UI without requiring a web host.

## Web setup (optional)

1. Copy `.env.example` to `.env` and set `API_KEY` (plus `DATABASE_URL` and `JWT_SECRET` if you want accounts and watchlists).
2. Start the server with `npm run dev` for development or `npm start` for production.
3. Open `http://localhost:3000`.

## Features

- Anime catalog, search, detail, episode, filters, and ranking.
- Exact same Express/EJS/Tailwind UI on web and desktop.
- API endpoints under `/v1`, protected by the `x-api-key` header.
- Optional accounts, watchlist, and episode progress backed by PostgreSQL (`DATABASE_URL` + `JWT_SECRET`).
- Realtime chat through Socket.IO.

## License

MIT. See [LICENSE](LICENSE).
