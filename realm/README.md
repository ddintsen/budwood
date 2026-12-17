# Budwood realm

Leave something that keeps growing: Budwood is an orchard on Gno.land where a cutting you leave grows on in other hands, and the chain remembers every one.

Two Gno packages, written for Gno 1.8, on Gno.land mainnet and the Onyx testnet:

- `p/growth` is the growth package. From a few integers (seed, habit, blossom, leaf, age, cuttings) it grows a tree and draws it as SVG. It uses integers only (truncating division, a 32-bit hash, a sine table), so it gives the same tree as the JavaScript rules the web app runs in the browser. Its tests compare the Gno output with SHA-256 hashes made by that JavaScript code on 58 trees (`parity_cases_test.gno`, written by `tools/make-gno-vectors.mjs`).
- `r/orchard` is the realm. It takes no coins, keeps no balance and has no administrator.

## Words

| Word | Meaning |
| --- | --- |
| seedling | a tree an address raises from its own choice of form and name; the only way a new variety starts |
| cut | a new tree grown from a grown branch of any tree, taken by anyone |
| gift | a new tree grown from a cutting its grower left for an address or on the table, with a wish |
| offer | a cutting set aside and not yet accepted |
| table | the open offers left for a stranger |
| variety | all the wood that came from one founder or seedling; it keeps that tree's name |
| hands | the trees a tree's wood came through, going back |
| line | every tree grown from a tree by a cut or a gift, at any depth |
| limb | a cutting grafted onto a branch of another tree |

## Calls

Every write is a plain wallet call (`MsgCall`) that sends no coins. Another realm cannot make one for a wallet.

| Call | Returns | What it does |
| --- | --- | --- |
| `Plant(cur realm, name string, habit, blossom, leaf int) int` | tree | raises a seedling: habit 0 to 2, blossom 0 to 7, leaf 0 to 3; starts at generation 1 |
| `Take(cur realm, donor, donorBranch int) int` | tree | cuts a grown branch of any tree, founders included; the new tree starts at generation 3 |
| `Offer(cur realm, tree, branch int, to address, wish int) int` | offer | sets a cutting of your tree aside with a wish 1 to 8; `to` empty puts it on the table |
| `Accept(cur realm, offer int) int` | tree | grows an open offer into a new tree of yours, at generation 4 or 5 |
| `Withdraw(cur realm, offer int)` | | takes back your offer while nobody has accepted it |
| `Graft(cur realm, tree, stock, donor, donorBranch int)` | | binds a limb from the donor's grown branch onto branch `stock` of your tree |
| `Prune(cur realm, tree int)` | | removes the newest limb on your tree; it stays on record |

## The wishes

A closed list; there is no free text on a cutting.

| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| a long spring | a new start | a quiet year | good company | courage | patience | good luck | a safe road |

0 means no wish: cuts, seedlings and founders.

## Rules the realm keeps

**Where wood comes from**

- A cutting comes only from a branch that has already grown: the donor is in generation 2 or later and the branch belongs to a generation before the one still lengthening. Only a tree's own wood gives cuttings, not the limbs grafted onto it. A graft elsewhere on the donor does not change this.
- A cut or gift is the wood of that branch: `seed = growth.CuttingSeed(donor seed, branch)`, with the donor's habit, blossom, leaf and name. The same branch always grows the same tree.
- A tree's age counts from `plantedAt`, a growth clock. A tree that starts at generation g gets `plantedAt = born - growth.GenStart[g-1]` (`GenStart` is 0, 3, 8, 24, 100, 700, 4000 blocks). `born` is the real block.
- A seedling starts at generation 1, a cut at 3. A gift starts at the generation its giver's tree was in **when the offer was made**, held to 4 or 5. No tree starts above generation 3 without an offer a grower signed.
- `owner`, `variety`, `depth`, `parent`, `branch`, `giver`, `wish`, `born`, `plantedAt`, `seed` and traits are written once. No call changes them, and nothing the donor does later (grafting, pruning, offering) changes a tree grown from it. An accepted cutting cannot be withdrawn or deleted by anyone.

**Offers and the table**

- Only the owner of a tree offers its wood. Founder trees have no owner, so they never give.
- A tree has at most one open offer. The branch, seed, traits, starting generation, address and wish are fixed when it is made.
- Nobody accepts their own offer, or one left for another address. An offer is accepted at most once. Only the giver withdraws, and only while it is open. There is no expiry.
- The table keeps itself: an address may accept from the table while its accepts from the table are fewer than 1 + the cuttings of its own that others have accepted (from the table or by name). So a newcomer takes one freely; to take another, someone must first accept one of theirs. Cuts and offers left by name do not count against it.

**Seedlings, limbs and limits**

- An address raises one seedling. A variety name is unique, ignoring letter case; it takes 1 to 24 letters, digits, spaces, hyphens and apostrophes, with no space at either end and no two in a row.
- An address holds at most 6 trees (seedling, cuts and gifts together). The orchard holds at most 2000, the 8 founders included.
- A limb copies the donor's traits when it is bound. A tree carries 4 limbs at a time and 12 in its whole life; `Prune` marks the newest one removed with the block and keeps the record.
- A tree is grown within 440 pieces of wood, 260 flowers and 110 leaves.
- A tree changes only by its owner; founder trees change for nobody. Trees are never transferred.

## Reads

None of these changes anything. Numbers are JSON numbers; addresses are strings, `""` when there is none; blocks are chain heights.

| Read | Returns |
| --- | --- |
| `Count() int` | trees in the orchard |
| `TreeJSON(id int) string` | one tree |
| `List(offset, count int) string` | trees, newest first, at most 24: `{"total","height","trees":[tree]}` |
| `OfferJSON(offer int) string` | one offer, open or closed |
| `Table(offset, count int) string` | open offers left for a stranger, newest first, at most 24: `{"total","height","offers":[offer]}` |
| `Hands(tree int) string` | the hands behind a tree, at most 12 |
| `Line(tree int) string` | the line of a tree, at most 100 trees and 12 hands |
| `Spread(donor int) string` | trees that now carry a limb from the donor, at most 50 |
| `Variety(tree, offset, count int) string` | the variety the tree belongs to, with its journey, at most 24 entries a call |
| `Grower(who address) string` | what is counted for an address |
| `Mark(who address) string` | the SVG of the address's first tree as it is now, `""` if it has none |
| `Render(path string) string` | Markdown pages |

Reads of a tree or offer number that does not exist stop with `there is no tree N` or `there is no cutting offer N`. A negative offset or count is read as 0.

### A tree

```json
{"id":11,"name":"White founder","owner":"g1...","founder":false,
 "seed":123456,"habit":0,"blossom":0,"leaf":0,
 "plantedAt":99976,"born":100000,"height":100000,"age":4,"elong":0,
 "how":"gift","variety":1,"depth":2,"parent":10,"branch":5,"giver":"g1...","wish":8,
 "offer":null,
 "grafts":[{"on":0,"at":5,"bound":3,"seed":654321,"habit":1,"blossom":1,"leaf":1,
            "from":2,"branch":5,"height":100040,"prunedAt":0}]}
```

- `how` is `founder`, `seedling`, `cut` or `gift`. `variety` is the id of the first tree of the wood; `depth` counts hands from it. `parent` and `branch` are 0 for founders and seedlings. `giver` and `wish` are set only on gifts.
- `age` (1 to 7) and `elong` (0 to 1000) are at `height`.
- `offer` is the tree's open offer or `null`: `{"id","to","branch","gen","wish","height"}`. There is no read of the offers left for one address: they are the trees in `List` whose `offer.to` is that address, and a shared link can carry the offer number.
- `grafts` lists every limb ever bound, oldest first. **To draw the tree now, pass only those with `prunedAt` 0 to the growth rules.** To draw it as it was at block h (h not before `born`): age from `h - plantedAt`, and the limbs with `height <= h` and (`prunedAt` 0 or `prunedAt > h`).

### An offer

```json
{"id":3,"tree":10,"variety":1,"name":"White founder","owner":"g1...","to":"",
 "branch":5,"seed":654321,"habit":0,"blossom":0,"leaf":0,"gen":4,"wish":8,
 "height":100000,"state":"open","closedAt":0,"taken":0}
```

`owner` is the giver, `to` is empty for the table, `height` is the block it was made. `state` is `open`, `accepted` or `withdrawn`; `taken` is the tree grown from it. The tree it will grow has this `seed`, `habit`, `blossom` and `leaf`, starts at age `gen` with `elong` 0 and has no limb, so it can be drawn before anyone signs. Offers are never deleted.

### Hands

```json
{"tree":11,"height":100100,"hands":[
  {"tree":10,"owner":"g1...","born":100000,"child":11,"passed":100020,"how":"gift","wish":8},
  {"tree":1,"owner":"","born":500,"child":10,"passed":100000,"how":"cut","wish":0}],
 "cutShort":false}
```

Newest first, one entry for each time the wood passed on: it came from `tree` (its `owner`, born at `born`) and became `child` at block `passed`, as a `cut` or a `gift` with a `wish`. The first entry's `child` is the tree asked about. **The wishes a tree holds are the unbroken run of gifts at the start of the list; a cut breaks it.** At most 12 entries; `cutShort` is true when the wood goes further back.

### Line

```json
{"tree":1,"height":100100,"deepest":2,"trees":[
  {"id":10,"parent":1,"depth":1,"owner":"g1...","born":100000,"plantedAt":99992,"how":"cut","wish":0},
  {"id":11,"parent":10,"depth":2,"owner":"g1...","born":100020,"plantedAt":99996,"how":"gift","wish":8}],
 "cutShort":false}
```

Breadth first: nearer trees first, children of one tree oldest first. `depth` counts hands from the tree asked about. At most 100 trees and 12 hands; `cutShort` is true when the line goes on beyond either. `deepest` is the largest depth listed. Limbs are not part of the line; they are in `Spread`.

### Spread

```json
{"donor":2,"trees":[{"id":11,"name":"White founder","owner":"g1...","cuttings":1}],"cutShort":false}
```

Only limbs on a tree now; `cuttings` is how many of them came from the donor.

### Variety

```json
{"variety":9,"name":"Event Pear","founder":false,"breeder":"g1...","height":100100,
 "trees":2,"keepers":2,"deepest":1,"limbs":0,"total":3,
 "journey":[
  {"how":"seedling","tree":9,"owner":"g1...","from":0,"branch":0,"giver":"","wish":0,"block":100000,"prunedAt":0},
  {"how":"cut","tree":12,"owner":"g1...","from":9,"branch":5,"giver":"","wish":0,"block":100040,"prunedAt":0},
  {"how":"graft","tree":11,"owner":"g1...","from":12,"branch":5,"giver":"","wish":0,"block":100050,"prunedAt":100060}]}
```

Any tree of the wood may be asked about. `trees` counts trees of this wood, `keepers` distinct addresses that hold one (founders have no owner), `deepest` the most hands from the first tree, `limbs` limbs of this wood now on trees. `total` is the length of the journey; `offset` and `count` page through it, oldest first. For a `graft` entry, `tree` is the host, `owner` its owner, `from` and `branch` the donor, `block` when it was bound.

### Grower

```json
{"owner":"g1...","trees":2,"first":10,"seedling":0,"tableAccepts":1,"accepted":0,"mayTakeFromTable":false}
```

`accepted` counts cuttings of this address that others accepted. `mayTakeFromTable` is the table rule alone; the limit of 6 trees applies as well.

## Pages (`Render`)

| Path | Page |
| --- | --- |
| `""`, `page/N` | the orchard: the newest cuttings on the table, trees newest first |
| `table`, `table/N` | the table, 24 a page |
| `tree/ID` | one tree: picture, where it came from, the hands before it, a summary of its line, its open offer, its limbs, where its wood went as limbs |
| `variety/ID`, `variety/ID/N` | the variety of tree ID: its figures and its journey, 24 entries a page |

## Events

Each act emits one event. All carry `tree` (the tree made or changed), `parent` (that tree's parent, `0` for none) and `owner`. All values are strings.

| Type | `tree` | Further attributes |
| --- | --- | --- |
| `Plant` | the seedling | |
| `Take` | the new tree | `branch` |
| `Offer` | the giver's tree | `offer`, `branch`, `to` (empty for the table), `wish` |
| `Accept` | the new tree (`parent` is the giver's tree) | `offer`, `branch`, `giver`, `wish` |
| `Withdraw` | the giver's tree | `offer` |
| `Graft` | the host | `donor`, `branch` (of the donor), `at` (of the host) |
| `Prune` | the host | `donor`, `at` |

## Why a call stops

| Message | When |
| --- | --- |
| `call this from a wallet, not from another realm` | the write did not come straight from a wallet |
| `this realm takes no coins` | coins were sent |
| `this tree is not yours` | writing to another's tree or a founder; withdrawing another's offer |
| `there is no tree N`, `there is no cutting offer N` | unknown number |
| `that branch has not grown yet` | the donor branch does not exist or is still lengthening |
| `habit is 0 to 2, blossom 0 to 7 and leaf 0 to 3` | `Plant` traits |
| `the name takes ...`, `the name cannot start or end with a space or hold two in a row` | `Plant` name |
| `a variety already has that name` | `Plant` |
| `this address has raised its seedling; take or accept a cutting instead` | a second `Plant` |
| `one address holds at most 6 trees`, `the orchard is full` | `Plant`, `Take`, `Accept` |
| `a cutting left for someone carries one wish, 1 to 8` | `Offer` |
| `that is not an address`, `you cannot leave a cutting for yourself` | `Offer`; the first also `Grower` |
| `this tree already has a cutting set aside; withdraw it first` | `Offer` |
| `this cutting has already been accepted`, `this cutting was withdrawn` | `Accept`, `Withdraw` |
| `this is your own cutting`, `this cutting was left for someone else` | `Accept` |
| `take one, leave one: ...` | `Accept` from the table |
| `a tree carries at most 4 cuttings; prune one first`, `this tree has had its 12 cuttings; no more can be bound` | `Graft` |
| `a tree cannot give a cutting to itself`, `your tree is too young to graft: wait for its third generation`, `a cutting cannot be bound on that branch now` | `Graft` |
| `there is no cutting on this tree` | `Prune` |

## Gas

Measured with `gno test` (Gno 1.8 toolchain) on 2 December 2026. Each figure is a test's gas minus its setup, so a real call costs somewhat more (signature and state loading are not included). A block on Onyx allows 3,000,000,000 gas, and so does a node's query.

| Call or read | Case | Gas |
| --- | --- | --- |
| `Plant` | a seedling | 3 million |
| `Take` | from a grown tree: upright, spreading, weeping | 69, 54, 82 million |
| `Take` | from the tree with the most wood | 130 million |
| `Offer` | from a grown spreading tree | 74 million |
| `Accept` | | 3 million |
| `Withdraw` | | 1 million |
| `Graft` | at generation 3, at generation 6 | 69, 151 million |
| `Prune` | | 1 million |
| `Hands` | 12 hands | 50 million |
| `Line` | 100 trees | 436 million |
| `List`, `Table`, `Variety` | | 14, 11, 7 million |
| `Mark` | the longest picture | 1,024 million |
| Tree page (`Render`) | a founder with a line of 100 | 510 million |
| Tree page (`Render`) | the longest picture and a line of 100 | 1,332 million |

Storage added by a call, in bytes, from filetests run one step at a time: `Plant` (first by an address) about 13,900; `Take` about 12,100 the first time and 8,000 after; `Offer` 3,500 to 4,400; `Accept` (first by an address) about 11,900; `Graft` about 5,000; `Withdraw` and `Prune` release about 1,000.

## Test

With a Gno 1.8 toolchain, run `gno test -v .` in `p/growth` and in `r/orchard`. The realm needs the `avl` and `testutils` packages from the Gno examples. `r/orchard/filetests` checks the events.

The paths in the sources (`gno.land/p/budwood/growth`, `gno.land/r/budwood/orchard`) are placeholders; `node tools/pack-realm.mjs --ns <namespace>` rewrites them for upload.

On Gno.land mainnet since 14 and 15 December 2026 (blocks 2,282,927 and 2,296,914), and on Onyx since 8 December 2026, as `gno.land/p/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/growth` and `gno.land/r/g1kveflkr3w27s26v2ej700lvaka6qqnw8dhzk4a/orchard`. Storage deposit paid on Onyx when each was switched on: 5.75 and 17.54 test GNOT.
