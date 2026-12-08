# Budwood

**Leave something that keeps growing.** Budwood is an orchard on [Gno.land](https://gno.land). Take a cutting from any grown branch, or leave one for a stranger with a wish. What you leave grows on in other hands, and the chain remembers every hand it passed through.

(Budwood is the wood a grower cuts buds from for grafting.)

Built for the [Gnome Tavern hackathon](https://dorahacks.io/hackathon/gnome-tavern/detail) on DoraHacks.

## Where it stands

| Part | State |
| --- | --- |
| Growth rules | Written twice, in Gno (`realm/p/growth`) and in JavaScript (`prototype/first-frame`), and held to the same test vectors: the Gno output matches SHA-256 hashes made by the JavaScript code on 58 trees. |
| Realm | `realm/r/orchard`, written in Gno with tests. It takes no coins, keeps no balance and has no administrator. Not yet uploaded to a chain. |
| Web app | Runs today as a **preview**: the orchard is computed in your browser by a JavaScript copy of the realm's rules and kept in `localStorage`. Nothing is read from a chain and no transaction is sent. Set `VITE_REALM_PATH` and the same app reads the realm through the Onyx RPC and signs with [Adena](https://www.adena.app/). |
| Onyx testnet | After the upload this table is updated with the realm path and the first transaction hashes. |

Live preview: https://budwood-ten.vercel.app

## What you can do

- **Raise a seedling.** Choose a form, a blossom colour and a leaf, and name it. It grows with the blocks: seven generations, about a day on Onyx. One seedling per address.
- **Take a cutting.** Choose a grown branch of any tree and plant it as a tree of your own. The same branch always grows the same tree, and it starts in its third generation.
- **Leave a cutting.** Choose a branch of your own tree and one of eight wishes (a long spring, a new start, a quiet year, good company, courage, patience, good luck, a safe road). Leave it on the table for whoever comes next, or set it aside for one address. Its link is what you share.
- **Accept a cutting.** It arrives fuller than a cut (generation 4 or 5), with the giver's tree and address written on it and the wishes of the gifts that led to it.
- **Graft.** Bind a limb from another tree onto yours; a tag at the binding says where it came from. Prune takes off the newest limb and keeps the record.
- **Come back to your line.** Your garden lists every tree grown from yours, at any depth, and what happened to your wood while you were away.

The table keeps itself: an address may accept from the table while its table accepts are fewer than one plus the cuttings of its own that others have accepted. Take one, leave one.

There are no coins, prices, tokens, rankings or free-text messages.

## Try the preview

Open the live preview, or run it locally (below). The preview wallet stands in for Adena and has **two stand-in growers**, so one visitor can play both hands of a gift:

1. Connect the preview wallet, raise a seedling, and wait a few seconds for it to reach its third generation.
2. Open your tree, choose **Leave a cutting**, pick a branch and a wish, and leave it on the table.
3. Open the wallet sheet and switch to the other preview grower, open the cutting's link and accept it.
4. Switch back: your garden says what grew from your wood while you were away.

`?blockms=100` makes a preview block pass every 100 ms; the default follows Onyx's 3.6 seconds.

## How it works

- **Growth is computed, not stored.** A tree is a few integers (seed, habit, blossom, leaf, the block it started on). Its age is the blocks since then, so nothing is written while trees grow.
- **One set of rules, two languages.** Integer-only growth (truncating division, a 32-bit hash, a sine table) means the realm and the browser draw the same tree.
- **The realm** (`realm/r/orchard`) has seven calls: `Plant`, `Take`, `Offer`, `Accept`, `Withdraw`, `Graft`, `Prune`. Each is a plain wallet call that sends no coins. It also answers read calls with JSON (`TreeJSON`, `List`, `Table`, `Hands`, `Line`, `Variety`, `Grower`, `Spread`, `OfferJSON`) and draws its own pages with `Render`. Any realm can show a grower's first tree through `Mark`.
- **The full contract**, with limits, gas figures and why a call stops, is in [`realm/README.md`](realm/README.md).

## Repository

| Path | What it is |
| --- | --- |
| `realm/p/growth` | The growth package: integer rules and the SVG picture of a tree. |
| `realm/r/orchard` | The realm. |
| `prototype/first-frame` | The same rules in JavaScript, the shared test vectors, and the checks the app imports. |
| `app` | The web app: Vite, Preact, three.js. `app/README.md` explains its layout. |
| `tools` | Helpers: the test vector generator, `pack-realm.mjs` and a local page (`adena-upload`) that uploads the two packages through Adena. |
| `DESIGN.md` | The visual system. |

## Run it

```powershell
cd app
npm install
npm run dev          # the preview, at http://127.0.0.1:4610
npm test             # unit tests: the realm's JavaScript copy, the story record
npm run e2e          # end to end in Chrome: the preview and a chain stand-in
```

Realm tests need a Gno 1.8 toolchain: run `gno test -v .` in `realm/p/growth` and in `realm/r/orchard`. The realm also needs the `avl` and `testutils` packages from the Gno examples.

To point the app at a realm, build with `VITE_REALM_PATH=gno.land/r/<namespace>/orchard`. The sources use placeholder paths; `node tools/pack-realm.mjs --ns <namespace>` rewrites them for the upload.

## Credits

Typefaces: Bricolage Grotesque and Hanken Grotesk (SIL Open Font License, via Fontsource). 3D: three.js. Interface: Preact. Build: Vite. The painted textures and the keeper figure were made for this project with image generation tools; the trees and everything else in the scene are drawn by the code.

## License

[MIT](LICENSE). The typefaces keep their own licence (SIL Open Font License).
