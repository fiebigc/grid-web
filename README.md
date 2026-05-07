# Precision Grid (web)

Precision infinite grid viewer for the browser: metric or imperial lines or dots, pan / pinch-zoom / two-finger rotate, edge rulers, themes, and display calibration (stored in `localStorage`). Built with **Vite** and **React**.

There is no backend; all state stays on the client.

## Requirements

- Node.js 20+ (LTS; CI uses 20.x — see [`.github/workflows/ci.yml`](.github/workflows/ci.yml))

## Develop

```bash
npm ci
npm run dev
```

Open the URL Vite prints (typically `http://localhost:5173/`).

## Production build

```bash
npm run build
```

Output is written to `dist/`. The file [`public/_redirects`](public/_redirects) is included for SPA-style routing on hosts such as **Cloudflare Pages**.

## Deploy (Cloudflare Pages)

| Setting | Value |
|--------|--------|
| **Framework preset** | None |
| **Build command** | `npm ci && npm run build` |
| **Build output directory** | `dist` |

Use **Node + npm only** on the build image (no Flutter or other runtimes required).

## License

MIT — see [LICENSE](LICENSE).

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` and `npm run build` before submitting.
