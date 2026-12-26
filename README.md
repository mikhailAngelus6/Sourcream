# Sourcream

Sourcream is an anime and comics catalog with a web interface, a Flutter client, and a JSON API. Catalog metadata is fetched from external providers; account, watchlist, and viewing progress data use PostgreSQL.

## Web setup

1. Install Node.js and dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`, and `API_KEY`.
3. Start the app with `npm run dev` for development or `npm start` for production.
4. Open `http://localhost:3000`.

The `DATABASE_URL` value must be a PostgreSQL connection string. Keep `.env` private. The old `config/database.yml` format is no longer used.

## Features

- Anime catalog, search, detail, episode, filters, and ranking.
- Comics catalog and chapters at `/komik`.
- API endpoints under `/v1`, protected by the `x-api-key` header.
- Optional accounts, watchlist, and episode progress backed by PostgreSQL.
- Realtime chat through Socket.IO.

## Flutter setup

```bash
cd App-Flutter/sourcream
flutter pub get
flutter run --dart-define=API_BASE_URL=http://localhost:3000/v1
```

For a physical device, set `API_BASE_URL` to the server's LAN address. Configure `API_KEY` at build time with `--dart-define=API_KEY=...`.

## Deployment configuration

Set these environment variables in the hosting provider:

- `BASE_URL`: public origin, such as `https://example.com`.
- `API_KEY`: long random value required by `/v1`.
- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_SECRET`: long random signing secret.
- `NODE_ENV=production` and `PORT` when required by the host.

The Flutter client uses `API_BASE_URL` and `API_KEY` build-time defines. The public chat embed also needs its Socket.IO URL set to the deployed origin.

`API_KEY` compiled into the Flutter app can be extracted from the client. Treat it as an access gate for basic abuse control, not as a private credential; enforce request limits at the hosting edge for public deployments.

## License

MIT. See [LICENSE](LICENSE).
