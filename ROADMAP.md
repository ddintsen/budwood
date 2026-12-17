# Budwood roadmap

Updated 17 December 2026.

Budwood is an orchard on Gno.land where a tree is something you pass on. You take a cutting, or leave one for a stranger with a wish; the realm grows it, draws it and keeps every hand it passed through. The orchard is on mainnet; the next step is strangers' cuttings on its table. After that the orchard grows into a way to see the chain itself: an explorer in the form of a game.

Updates are posted as [milestones on DoraHacks](https://dorahacks.io/buidl/53997/milestones).

## Where it stands

- The growth package and the orchard realm are on Gno.land mainnet at `gno.land/p/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/growth` and `gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard`, uploaded on 14 and 15 December 2026 in blocks 2,282,927 and 2,296,914, with 8 founder trees. [The mainnet paths](README.md#on-mainnet).
- The same code is live on the Onyx testnet since 8 December 2026 at the same paths, uploaded in blocks 1,715,229 and 1,715,567 and switched on in block 1,715,574 with 8 founder trees. [Paths and transactions](README.md#on-onyx).
- The realm takes no coins, keeps no balance and has no administrator. Its seven calls (`Plant`, `Take`, `Offer`, `Accept`, `Withdraw`, `Graft`, `Prune`) are covered by 69 Gno tests, the growth package by 12. [The contract](realm/README.md).
- Growth is computed from block height and never stored. The same integer rules run in Gno and in JavaScript and match the same SHA-256 hashes on 58 trees, so the realm's `Render` and the app draw the same tree.
- On mainnet, on 17 December 2026, two of our own wallets planted [tree 9](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/9) and [tree 12](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/12) through the live site, took a cutting of founder tree 1 as [tree 10](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/10), and left a cutting of tree 10 with the wish "good company", which the second wallet accepted as [tree 11](https://gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/11). No stranger has planted, grafted or left a cutting yet. On Onyx the first signed transaction through the site planted [tree 9](https://onyx.testnets.gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard:tree/9) on 10 December 2026.
- The app at [budwood.click](https://budwood.click) reads the mainnet realm through the public RPC and signs with Adena. A narrated [story film](https://budwood.click/about#film) of 2 min 23 s tells the idea and shows the interface.

## Before the Gnome Tavern deadline (18 December 2026)

| Deliverable | Evidence |
| --- | --- |
| A cutting taken, a cutting left with a wish, a gift accepted by a second address and a graft, all on the live realm | The `Take`, `Offer`, `Accept` and `Graft` receipts, and the pages the realm draws for those trees and that gift |
| The orchard open to visitors through judging, 18 to 21 December | A fresh wallet with a little GNOT plants a tree or takes a cutting through the live site |

## 2027

Budwood has no administrator, so the orchard that is live cannot be patched. Each step below ships as a new package or a new realm that reads the orchard, and the trees already planted keep growing as they are.

| Quarter | Deliverable | Evidence |
| --- | --- | --- |
| Q1 | Strangers at the table. Run the first open season in the mainnet orchard: cuttings left by people outside the team and accepted by others, with "take one, leave one" keeping the table. Check the app on real phones, in Safari and in Firefox. | Publish the number of growers, cuttings left and accepted, and the longest line of gifts, all read from the realm (`Spread`, `Line`, `Table`). Publish the storage deposit and gas of each call and the browser findings. |
| Q2 | Seasons. The block clock turns blossom, fruit, leaf fall and rest, so the same tree looks different each time you come back. One other realm shows a grower's tree through `Mark(address)`. | One tree drawn by the realm at four block heights shows four seasons. The Gno and JavaScript rules still match on the shared test vectors. A link to the realm that calls `Mark`. |
| Q3 | New varieties. A tree that carries two blossoms can set seed: a new variety the contract works out from both lines and names after both growers. Still no token and no price. | A seedling on chain whose page names both parent trees and both growers. Tests show that the same two lines always give the same variety, and that no variety appears without both. |
| Q4 | The orchard reads the chain, first as a read-only pilot: a block is a day, a busy hour is wind in the crowns, a new contract is a seedling at the orchard's edge, and the packages it builds on are limbs grafted onto its tree. Groves for others: one project, community or event plants a grove of its own. | A public page where a visitor walks one day of Gno.land and can open the block, transaction or package behind anything they see. One grove outside the team, with its members' trees and the cuttings they passed to each other. A written decision on what comes after the pilot. |

## How the steps are built

- **Seasons are computed, like growth.** A season is a function of the block height, with no stored state and no transaction to turn it. The rule lives beside the growth rules, in Gno and in JavaScript, held to shared test vectors as the growth rules are today.
- **A variety comes from two lines, never from a purchase.** The contract works it out from the two trees' own numbers, so the same parents always give the same variety and nobody can order one.
- **The explorer draws only what can be opened.** Blocks, transactions and package imports are read from the chain through the public RPC and the transaction indexer. Everything in the picture links to the block, transaction or package it stands for. The pilot writes nothing to the chain.
- **A grove is the line of one tree.** A community plants one tree; everyone who takes or accepts a cutting from it, at any depth, is in the grove. The orchard already keeps that line, so a grove needs no member list kept by its organiser.

## Who it is for

- People who would rather give than trade: a cutting with a wish, sent as a link, that grows on in someone else's garden.
- Communities and events that want a keepsake which keeps growing after the day itself: a grove of their own.
- Gno developers: a realm that draws its own pages as pictures, and a growth package any realm can import.

## Mainnet and the Builder Retention Prize

The mainnet orchard is the realm linked in the README; what is uploaded cannot be patched. The program's checkpoints are counted from the winners announcement:

| Program target | Month 3 | Month 6 |
| --- | --- | --- |
| Unique qualifying addresses | 50 | 100 |
| Transactions calling the project's realms | 500 | 1,500 |
| Monthly active addresses | 20 | 50 |
| Community followers or members | 200 | 500 |

Each checkpoint needs a live mainnet realm, a deployment link, a demo and usage numbers: at least one release or mainnet deployment and two public updates each month, and at least one external integration, beginning with a realm that shows a grower's tree through `Mark`. Team-funded and newly created wallets do not count. [Official criteria](https://dorahacks.io/hackathon/gnome-tavern/detail#builder-retention-prize).
