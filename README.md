# Budwood

**An orchard on Gno.land for anyone who would rather pass something on than own it: take a cutting from a tree, or leave one for a stranger with a wish, and it grows on in other hands.** It needs Gno because the orchard is the contract: a realm grows each tree with the blocks, draws it in `Render` and keeps every hand its wood passed through. No coins, no prices, no administrator.

(Budwood is the wood a grower cuts buds from for grafting.)

| Tree 11 on budwood.click | The same tree, drawn by the contract on gno.land |
| --- | --- |
| ![Tree 11 on the site: a White founder in blossom in a meadow at dusk, with the keys Take a cutting and Its journey](docs/media/mainnet-tree-11.jpg) | ![Tree 11 on gno.land: the same crown drawn in flat colours by the realm, with the line Kept by g1kveflk...zk4a and the wish good company under it](docs/media/mainnet-tree-11-on-gnoland.jpg) |

Tree 11 grew from the first cutting given on mainnet, on 17 December 2026, with the wish "good company". Both wallets are our own.

| At a glance | |
| --- | --- |
| Live app | https://budwood.click ([how to check it](https://budwood.click/entry.html), [the same facts as plain text](https://budwood.click/llms.txt)) |
| Story film | [2 min 23 s, on the About page](https://budwood.click/about#film) ([the file](https://budwood.click/media/budwood-story.mp4), [its captions](https://budwood.click/media/budwood-story.vtt)). A synthetic voice reads it over light music: "Daybreak" by Kevin MacLeod ([incompetech.com](https://incompetech.com)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The scenes that plant and graft are filmed in the preview build and say so on the screen; the rest is the live site and gno.land's own pages of the realm. |
| Mainnet deployment link | https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard |
| Mainnet realm and package paths | `gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard` and `gno.land/p/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/growth` ([a tree the realm draws](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/1)) |
| Testnet history (Onyx) | [the testnet orchard](https://onyx.testnets.gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard) |
| Tests | 81 Gno tests pass (12 growth, 69 orchard); `gno test -v .` in each package |
| On mainnet, 17 December 2026 | 8 founder trees and trees [9](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/9), [10](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/10), [11](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/11) and [12](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/12), all from two of our own wallets through the live site: two seedlings, a cutting taken from a founder tree, and a cutting left with a wish and accepted by the other wallet; nothing from a stranger yet |
| On Onyx, 10 December 2026 | 8 founder trees, and [tree 9](https://onyx.testnets.gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/9), planted through the live site from the author's own wallet at block 1,760,652; nothing from a stranger yet |

Built for the [Gnome Tavern hackathon](https://dorahacks.io/hackathon/gnome-tavern/detail) on DoraHacks. The entry: [dorahacks.io/build/53997](https://dorahacks.io/build/53997).

## Verify it in one minute

1. Open [tree 11 on gno.land](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/11). The realm draws the tree and lists the hands its wood passed through; our site has no part in that page.
2. Grow every tree yourself, with one command. It needs Node 18 or later, installs nothing and only reads:

   ```bash
   git clone https://github.com/ddintsen/budwood
   cd budwood
   node tools/check-mainnet.mjs
   ```

   It compares both contracts on mainnet with this repository, grows each tree here from the contract's numbers, has the contract draw the same tree, and compares the two drawings. From its output on 17 December 2026 (a young tree's sum changes as it grows):

   ```text
   Code published by g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a
     ok    p/growth: 5 files, the same as realm/p/growth
     ok    r/orchard: 3 files, the same as realm/r/orchard

   12 trees, each grown here and then by the contract
     ok    tree 1   e93b9bbe2987494f…  White founder
     ok    tree 2   4464b7da3b946028…  Blush founder
     …
     ok    tree 11  ca80bafd7658faf6…  White founder, a gift from tree 10
     ok    tree 12  099498759ae0f93d…  Cellar garden

   All 14 checks passed.
   ```

3. Follow the first gift on mainnet, 17 December 2026: branch 1433 of White founder grown as [tree 10](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/10) ([receipt](https://rpc.gno.land/tx?hash=0x05a322fb1930eef194b8a9d82f84a1d5279c914e3bc24b9fc37bd0ed509727a2)), a cutting of it left with the wish "good company" ([receipt](https://rpc.gno.land/tx?hash=0x9ee4cdd7a8909305c089df3ea6d68246eddbf87150d7c2e2c0f8c9730485c782)), and the second wallet accepting it as tree 11 ([receipt](https://rpc.gno.land/tx?hash=0x9391ba0fd230ef04ff56a1c0de45aee296db4e5d512182491b285211579feaad)).

## Where it stands

| Part | State |
| --- | --- |
| Growth rules | Written twice, in Gno (`realm/p/growth`) and in JavaScript (`prototype/first-frame`), and held to the same test vectors: the Gno output matches SHA-256 hashes made by the JavaScript code on 58 trees. |
| Realm | `realm/r/orchard`, written in Gno with tests, on Gno.land mainnet at [`gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard`](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard); on the Onyx testnet since 8 December 2026. It takes no coins, keeps no balance and has no administrator. |
| Web app | Reads that realm through the public mainnet RPC and signs with [Adena](https://www.adena.app/). Built without `VITE_REALM_PATH` it runs as a **preview**: the orchard is computed in your browser by a JavaScript copy of the realm's rules, and nothing is sent. |

Live app: https://budwood.click

## On mainnet

The orchard realm [`gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard`](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard) and the growth package [`gno.land/p/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/growth`](https://gno.land/p/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/growth$source), chain `gnoland-1`, [uploaded](https://rpc.gno.land/tx?hash=0xb355fe41b0d44736c6ec86e4e2fcaa9c317f394e9c5bcddf54e5e9bb56f416c4) in block 2,296,914 on 15 December 2026. The published site reads them. A build reads mainnet unless it is made with `VITE_GNO_NETWORK=onyx`.

## On Onyx

| What | Path or transaction |
| --- | --- |
| Growth package | `gno.land/p/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/growth` |
| Orchard realm | [`gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard`](https://onyx.testnets.gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard) ([source](https://onyx.testnets.gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard$source)) |
| Growth uploaded | `f83094ef36a8a191dba1e50582a6cffa35bc5726fbc460336a83b35f5bf664c1` (block 1715229) |
| Orchard uploaded | `3149e362476457d608f36a0753f5c3f36a32b49f437666b999710ede5f3951f3` (block 1715567) |
| Orchard switched on | `d4264da84b87ea76c84d94fdff383d9891cea5b1dad0fb6377b68df5937266b3` (block 1715574) |

## What you can do

- **Raise a seedling.** Choose a form, a blossom colour and a leaf, and name it. It grows with the blocks: seven generations, about a day on mainnet. One seedling per address.
- **Take a cutting.** Choose a grown branch of any tree and plant it as a tree of your own. The same branch always grows the same tree, and it starts in its third generation.
- **Leave a cutting.** Choose a branch of your own tree and one of eight wishes (a long spring, a new start, a quiet year, good company, courage, patience, good luck, a safe road). Leave it on the table for whoever comes next, or set it aside for one address. Its link is what you share.
- **Accept a cutting.** It arrives fuller than a cut (generation 4 or 5), with the giver's tree and address written on it and the wishes of the gifts that led to it.
- **Graft.** Bind a limb from another tree onto yours; a tag at the binding says where it came from. Prune takes off the newest limb and keeps the record.
- **Come back to your line.** Your garden lists every tree grown from yours, at any depth, and what happened to your wood while you were away.

The table keeps itself: an address may accept from the table while its table accepts are fewer than one plus the cuttings of its own that others have accepted. Take one, leave one.

There are no coins, prices, tokens, rankings or free-text messages.

## Try it

Open the live app. Reading the orchard needs nothing; to act you need [Adena](https://www.adena.app/) and a little GNOT for the network fee (the app offers to switch Adena to mainnet).

1. Raise a seedling, or open a founder tree and take a cutting.
2. Open your tree, choose **Leave a cutting**, pick a branch and a wish, and leave it on the table.
3. Send its link; whoever opens it can accept it.
4. Your garden says what grew from your wood while you were away.

Without a wallet, run the preview (below, no `VITE_REALM_PATH`): its stand-in wallet has **two growers**, so one visitor can play both hands of a gift. `?blockms=100` makes a preview block pass every 100 ms; the default follows mainnet's 3.5 seconds.

## How it works

- **Growth is computed, not stored.** A tree is a few integers (seed, habit, blossom, leaf, the block it started on). Its age is the blocks since then, so nothing is written while trees grow.
- **One set of rules, two languages.** Integer-only growth (truncating division, a 32-bit hash, a sine table) means the realm and the browser draw the same tree.
- **The realm** (`realm/r/orchard`) has seven calls: `Plant`, `Take`, `Offer`, `Accept`, `Withdraw`, `Graft`, `Prune`. Each is a plain wallet call that sends no coins. It also answers read calls with JSON (`TreeJSON`, `List`, `Table`, `Hands`, `Line`, `Variety`, `Grower`, `Spread`, `OfferJSON`) and draws its own pages with `Render`. Any realm can show a grower's first tree through `Mark`.
- **One orchard, one camera.** The app keeps one three.js scene behind every page. The home page is a camera flight through five chapters, a link flies the lens through cloud to the next page, and a page ends at nightfall. Without WebGL the same pages stand on a still rendered by that scene. [`DESIGN.md`](DESIGN.md) is the visual system.
- **The full contract**, with limits, gas figures and why a call stops, is in [`realm/README.md`](realm/README.md).

## Limits today

- On mainnet each action costs a real network fee, and a storage deposit when it stores something new. Beyond its eight founder trees, the orchard there holds four trees, all from two of our own wallets (17 December 2026).
- No administrator also means no patches: a fix would be a new realm.
- 6 trees per address, 2,000 trees in the orchard.
- "Take one, leave one" counts addresses, not people.
- Not yet checked on real phones, Safari or Firefox.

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

## Roadmap

The direction: Budwood grows from one orchard into a way to see the chain itself, an explorer in the form of a game. Plans for 2027, in the order we mean to build them. None of this is on chain yet. Quarter by quarter, with the evidence each step will leave: [ROADMAP.md](ROADMAP.md).

- **First quarter: strangers at the table.** Cuttings left by people outside the team and accepted by others, checks on phones and in other browsers, and the first strangers in the mainnet orchard.
- **Second quarter: seasons.** The orchard already keeps its time in blocks. Next the block clock turns the seasons: blossom, fruit, leaf fall, rest. The same tree looks different each time you come back. One other realm shows a grower’s tree through `Mark`.
- **Third quarter: new varieties.** A tree that carries two blossoms can set seed: a new variety the contract works out from both lines and names after both growers. Still no token and no price.
- **Fourth quarter: the orchard reads the chain.** The same world becomes a living picture of Gno.land: a block is a day, a busy hour is wind in the crowns, a new contract is a seedling at the orchard’s edge, and the packages it builds on are limbs grafted onto its tree. You walk through what the chain is doing instead of reading a table. And groves for others: a project, a community or an event plants a grove of its own.

Updates are posted as [milestones on DoraHacks](https://dorahacks.io/buidl/53997/milestones). The source as submitted: [release `gnome-tavern-2026`](https://github.com/ddintsen/budwood/releases/tag/gnome-tavern-2026).

## Credits

Typefaces: Instrument Serif and Hanken Grotesk (SIL Open Font License, via Fontsource). 3D: three.js. Interface: Preact. Build: Vite. The painted surfaces of the 3D world (cloud bands, hills, bark, a petal, the meadow floor) and the night picture were made for this project with image generation tools; the trees, the gnomes and the light are built by the code. The film's music is "Daybreak" by Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/); its voice is synthetic.

## License

[MIT](LICENSE). The typefaces keep their own licence (SIL Open Font License).
