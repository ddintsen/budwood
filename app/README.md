# Budwood web app

The web app for Budwood: an orchard on Gno.land where you raise a seedling, it grows as blocks pass, and cuttings pass from tree to tree and from hand to hand. Vite and Preact, plain JavaScript, no backend.

The app draws every tree with the same integer rules the realm uses (`../prototype/first-frame/grow.mjs` and `draw.mjs`), so a tree in the browser and the picture gnoweb shows for it are the same tree.

## Two ways it runs

- **Chain build.** Set `VITE_REALM_PATH` (for example `gno.land/r/<namespace>/orchard`) when you build. The app reads the realm through `vm/qeval` on the mainnet RPC, or on the Onyx RPC in a build made with `VITE_GNO_NETWORK=onyx` (its JSON read calls) and signs `Plant`, `Take`, `Offer`, `Accept`, `Withdraw`, `Graft` and `Prune` with the Adena wallet (`DoContract` with a `/vm.m_call` message).
- **Preview build.** With no realm path the app runs a JavaScript copy of the realm in the browser (`src/chain/sim.js`) and a preview wallet that asks for approval in the page. Every page says it is a preview: nothing is on a chain. `?blockms=100` makes blocks pass faster, `?standin=none|locked|wrongnetwork|reject|fail` shows one wallet state.

## Run, test, build

```
npm install
npm run dev          # http://127.0.0.1:4610
npm test             # unit tests: the JavaScript copy of the realm keeps the realm's checks
npm run e2e          # end-to-end tests in Chrome: preview build, chain build against a stand-in node and Adena, accessibility
npm run build        # to dist/, or to $BUDWOOD_OUT
```

Optional build settings: `VITE_GNO_NETWORK` (`onyx` for the testnet, mainnet otherwise), `VITE_REALM_PATH`, `VITE_RPC_URL`, `VITE_BUIDL_URL`.

## Layout

- `src/chain` the realm copy (`sim.js`), the preview chain, the RPC reader (`rpc.js`, `wire.js`)
- `src/wallet` Adena (`adena.js`), the preview wallet, the wallet and transaction states (`wallet.js`)
- `src/scene` where the tree stands and its tags hang (`place.js`, `layout.js`), the scene and branch picking (`Scene.jsx`), the picture shown before 3D is ready (`Still.jsx`)
- `src/scene3d` the one three.js world behind every page: trees, meadow, lantern, table, the gnomes (figures built in code), the camera rig and its shots, the hours of light, cloud and nightfall
- `src/flight.js` the passage from page to page; `src/site.css` the one stylesheet
- `src/screens` home (the flight in five chapters), plant, orchard, tree, cutting, graft, garden, variety and the pages that explain the orchard
- `e2e` Playwright tests driven through the installed Chrome (`playwright-core`)
- `scripts/film` how the story film on the About page is made: `takes.mjs` says what each take shows, `capture.mjs` films them frame by frame from the running app (the live build, the preview build, gno.land's pages), `voice.py` has a synthetic voice read `narration.json` (it needs `pip install edge-tts`, an unofficial client of Microsoft Edge's read-aloud voices), `bed.sh` cuts and levels the film's music, a ready-made piece ("Daybreak" by Kevin MacLeod, incompetech.com, CC BY 4.0; the credit is `MUSIC.txt`, the MP3 is not kept in the repository), `assemble.mjs` joins the picture, the voice and the music and writes the film, its poster and its captions into `public/media` (both need `ffmpeg`); `music.py` is the earlier score written by code, no longer used
