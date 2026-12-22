# Sugar Mill Solution

A React dashboard for bag counts, conveyor checkpoints, godown receipts and safety alerts.

## Run the demo

```sh
npm ci
npm run demo
```

Open the local URL printed by Vite. The demo runs without a backend and uses simulated counts and sample alerts. Run `npm run standalone` to generate a self-contained HTML file.

## Connected dashboard

Run `npm run dev` with the separate mill backend listening on port 8000. Run `npm run build` to generate the frontend in `dist/`.

The demo includes compressed, muted camera clips and alert images. Original recordings and generated HTML files stay outside Git. See [DEMO.md](DEMO.md) for playback details.

## Netlify demo

`netlify.toml` runs `npm run build:demo` and publishes `dist/`. This static demo opens directly on Overview without a login or a mill backend. Visitors can access the demo recordings. Run `npm run build:demo` followed by `npm run preview` to test it locally.
