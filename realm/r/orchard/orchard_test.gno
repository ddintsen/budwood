package orchard

import (
	"chain"
	"strings"
	"testing"

	"gno.land/p/budwood/growth"
	"gno.land/p/nt/testutils/v0"
)

// Helpers ------------------------------------------------------------------

// SetRealm only counts for the frame that calls it, so tests call it themselves: testing.SetRealm(testing.NewUserRealm(addr("alice"))).
func addr(who string) address { return testutils.TestAddress(who) }

// mustPanic: the call must stop with a message that holds want, so a test cannot pass for the wrong reason.
func mustPanic(t *testing.T, what, want string, fn func()) {
	r := revive(fn)
	if r == nil {
		t.Fatalf("%s: expected a panic", what)
	}
	got := ""
	switch v := r.(type) {
	case string:
		got = v
	case error:
		got = v.Error()
	}
	if !strings.Contains(got, want) {
		t.Fatalf("%s: stopped with %q, want a message holding %q", what, got, want)
	}
}

// firstStock is the first branch of the tree's own wood that takes a cutting now.
func firstStock(t *testing.T, id int, others []int) int {
	tr := get(id)
	age, _ := growth.AgeAt(testingHeight() - tr.plantedAt)
	for _, c := range []int{5, 6, 7, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 85, 86, 87, 88, 89, 90, 91, 92} {
		if growth.StockOK(tr.seed, tr.habit, c, age-1, others) {
			return c
		}
	}
	t.Fatalf("no branch of tree %d takes a cutting at generation %d", id, age-1)
	return 0
}

// anyBranch is a branch of a grown donor tree.
func anyBranch(t *testing.T, id int) int {
	tr := get(id)
	age, _ := growth.AgeAt(testingHeight() - tr.plantedAt)
	for _, c := range []int{5, 6, 7, 21, 22, 23} {
		if growth.HasBranch(tr.seed, tr.habit, c, age-1) {
			return c
		}
	}
	t.Fatalf("no grown branch on tree %d", id)
	return 0
}

var theHeight int64

func testingHeight() int64 { return theHeight }

func setHeight(h int64) {
	theHeight = h
	testing.SetHeight(h)
}

// The founders are planted when the realm loads, 24000 blocks "ago", so they are grown now.
func TestFoundersAreGrownAndNobodysTrees(cur realm, t *testing.T) {
	setHeight(100000)
	if Count() < 8 {
		t.Fatalf("expected 8 founder trees, got %d", Count())
	}
	for id := 1; id <= 8; id++ {
		tr := get(id)
		age, elong := growth.AgeAt(100000 - tr.plantedAt)
		if !tr.founder || tr.owner != "" || age != 7 || elong != 1000 || tr.blossom != id-1 {
			t.Errorf("founder %d: %+v age %d elong %d", id, tr, age, elong)
		}
	}
	// every founder has a branch to take a cutting from
	for id := 1; id <= 8; id++ {
		anyBranch(t, id)
	}
}

// Nobody changes a tree that is not theirs.
func TestNobodyChangesATreeThatIsNotTheirs(cur realm, t *testing.T) {
	setHeight(100000)
	alice := testutils.TestAddress("alice")
	testing.SetRealm(testing.NewUserRealm(addr("alice")))
	id := Plant(cross(cur), "Alice tree", 1, 2, 3)
	setHeight(100040) // generation 4
	stock := firstStock(t, id, nil)
	branch := anyBranch(t, 1)
	before := TreeJSON(id)

	testing.SetRealm(testing.NewUserRealm(addr("mallory")))
	mustPanic(t, "graft on a tree that is not yours", "not yours", func() { Graft(cross(cur), id, stock, 1, branch) })
	mustPanic(t, "prune on a tree that is not yours", "not yours", func() { Prune(cross(cur), id) })

	// a founder tree belongs to nobody, not even to the planter of the realm's first call
	testing.SetRealm(testing.NewUserRealm(addr("alice")))
	mustPanic(t, "graft onto a founder", "not yours", func() { Graft(cross(cur), 1, 5, 2, anyBranch(t, 2)) })
	mustPanic(t, "prune a founder", "not yours", func() { Prune(cross(cur), 1) })
	_ = alice
	if TreeJSON(id) != before {
		t.Errorf("the tree changed")
	}
	Graft(cross(cur), id, stock, 1, branch) // the owner can
	if TreeJSON(id) == before {
		t.Errorf("the owner's graft did not take")
	}
	testing.SetRealm(testing.NewUserRealm(addr("mallory")))
	mustPanic(t, "prune by a stranger", "not yours", func() { Prune(cross(cur), id) })
}

// The realm accepts no coins.
func TestNoCoins(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("coiner")))
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", 1)})
	count := Count()
	mustPanic(t, "plant with coins", "no coins", func() { Plant(cross(cur), "Coin tree", 0, 0, 0) })
	if Count() != count {
		t.Errorf("a tree was planted with coins")
	}
	testing.SetOriginSend(nil)
	id := Plant(cross(cur), "Coin tree", 0, 0, 0)
	setHeight(100040)
	stock := firstStock(t, id, nil)
	branch := anyBranch(t, 1)
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", 5)})
	mustPanic(t, "graft with coins", "no coins", func() { Graft(cross(cur), id, stock, 1, branch) })
	if len(get(id).grafts) != 0 {
		t.Errorf("a graft was bound with coins")
	}
	testing.SetOriginSend(nil)
	Graft(cross(cur), id, stock, 1, branch)
	testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", 1)})
	mustPanic(t, "prune with coins", "no coins", func() { Prune(cross(cur), id) })
	if len(get(id).grafts) != 1 {
		t.Errorf("a graft was pruned with coins")
	}
	testing.SetOriginSend(nil)
}

// Only a wallet calls: another realm cannot plant, graft or prune on a wallet's behalf.
func TestOnlyWalletsCall(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("walletuser")))
	id := Plant(cross(cur), "Wallet tree", 1, 2, 3)
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/other/proxy"))
	mustPanic(t, "plant through a realm", "from a wallet", func() { Plant(cross(cur), "Proxy tree", 0, 0, 0) })
	mustPanic(t, "prune through a realm", "from a wallet", func() { Prune(cross(cur), id) })
}

// A cutting can only come from a branch that has already grown.
func TestACuttingComesFromGrownWood(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("bobby")))
	bob := Plant(cross(cur), "Bobby", 1, 2, 3)
	_ = bob
	setHeight(100040)
	testing.SetRealm(testing.NewUserRealm(addr("donorowner")))
	donor := Plant(cross(cur), "Young donor", 1, 2, 3) // planted now: generation 1
	testing.SetRealm(testing.NewUserRealm(addr("grafter")))
	grafter := Plant(cross(cur), "Grafter", 1, 2, 3)
	setHeight(100100) // grafter 60 blocks old (generation 4), donor 60 too
	testing.SetRealm(testing.NewUserRealm(addr("grafter")))
	stock := firstStock(t, grafter, nil)
	d := get(donor)
	dAge, _ := growth.AgeAt(100100 - d.plantedAt)
	// a branch that exists in the donor now but only in its youngest generation is not grown yet
	young := -1
	for _, c := range []int{21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 85, 86, 87, 88, 89, 90, 91} {
		if growth.HasBranch(d.seed, d.habit, c, dAge) && !growth.HasBranch(d.seed, d.habit, c, dAge-1) {
			young = c
			break
		}
	}
	if young < 0 {
		t.Fatalf("no branch of the youngest generation found on the donor")
	}
	mustPanic(t, "cutting from the generation still growing", "has not grown yet", func() { Graft(cross(cur), grafter, stock, donor, young) })
	mustPanic(t, "cutting from a branch that does not exist", "has not grown yet", func() { Graft(cross(cur), grafter, stock, donor, 999999) })
	mustPanic(t, "cutting from a shoot id", "has not grown yet", func() { Graft(cross(cur), grafter, stock, donor, 4) })
	mustPanic(t, "cutting from a tree that does not exist", "there is no tree", func() { Graft(cross(cur), grafter, stock, 4242, 5) })
	if len(get(grafter).grafts) != 0 {
		t.Errorf("a graft was bound from wood that has not grown")
	}
	Graft(cross(cur), grafter, stock, 1, anyBranch(t, 1)) // grown wood is fine
	if len(get(grafter).grafts) != 1 {
		t.Errorf("a graft from grown wood did not take")
	}
}

// A graft's traits and origin never change afterwards, even if the donor prunes.
func TestAGraftNeverChanges(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("donorbob")))
	donor := Plant(cross(cur), "Donor Bob", 1, 2, 3)
	testing.SetRealm(testing.NewUserRealm(addr("takeralice")))
	taker := Plant(cross(cur), "Taker Alice", 1, 2, 3)
	setHeight(100500) // both in generation 5
	testing.SetRealm(testing.NewUserRealm(addr("donorbob")))
	dstock := firstStock(t, donor, nil)
	Graft(cross(cur), donor, dstock, 3, anyBranch(t, 3)) // the donor carries a cutting of its own
	testing.SetRealm(testing.NewUserRealm(addr("takeralice")))
	tstock := firstStock(t, taker, nil)
	Graft(cross(cur), taker, tstock, donor, anyBranch(t, donor))
	before := TreeJSON(taker)
	g := get(taker).grafts[0]
	if g.from != donor || g.blossom != get(donor).blossom || g.habit != get(donor).habit || g.leaf != get(donor).leaf || g.seed != growth.CuttingSeed(get(donor).seed, g.branch) {
		t.Errorf("the cutting does not carry the donor's traits: %+v", g)
	}
	// the donor prunes and grafts again: the cutting on the other tree is exactly what it was
	testing.SetRealm(testing.NewUserRealm(addr("donorbob")))
	Prune(cross(cur), donor)
	if len(get(donor).live()) != 0 {
		t.Errorf("prune left the donor's own cutting")
	}
	setHeight(100500)
	if TreeJSON(taker) != before {
		t.Errorf("a cutting changed after the donor pruned:\n%s\n%s", before, TreeJSON(taker))
	}
	if !strings.Contains(Render("variety/"+itoa(donor)), "Taker Alice") {
		t.Errorf("the variety page does not list where the cutting went")
	}
	if !strings.Contains(Render("tree/"+itoa(donor)), "Taker Alice") {
		t.Errorf("the donor's page does not list where the cutting went")
	}
	// ...and the donor's tree itself changed back, the taker's did not
	if len(get(donor).live()) != 0 || len(get(taker).live()) != 1 {
		t.Errorf("unexpected grafts")
	}
}

// Trees and grafts have hard limits.
func TestHardLimits(cur realm, t *testing.T) {
	setHeight(200000)
	// one address holds only so many trees, one of them a seedling
	testing.SetRealm(testing.NewUserRealm(addr("planter")))
	Plant(cross(cur), "Tree 0", 1, 2, 3)
	for i := 1; i < MaxPerOwner; i++ {
		testing.SetRealm(testing.NewUserRealm(addr("planter")))
		Take(cross(cur), 1, anyBranch(t, 1))
	}
	testing.SetRealm(testing.NewUserRealm(addr("planter")))
	mustPanic(t, "a seventh tree", "at most 6 trees", func() { Take(cross(cur), 1, 5) })
	// the orchard holds only so many
	old := treeLimit
	treeLimit = Count()
	testing.SetRealm(testing.NewUserRealm(addr("newcomer")))
	mustPanic(t, "a tree into a full orchard", "full", func() { Plant(cross(cur), "No room", 0, 0, 0) })
	treeLimit = old
	// names, traits
	testing.SetRealm(testing.NewUserRealm(addr("namer")))
	for _, bad := range []string{"", strings.Repeat("a", MaxNameLen+1), "a[b](c)", "<b>x</b>", "tab\there", " lead", "trail ", "new\nline"} {
		bad := bad
		mustPanic(t, "name "+bad, "name", func() { Plant(cross(cur), bad, 0, 0, 0) })
	}
	mustPanic(t, "habit 3", "habit is 0 to 2", func() { Plant(cross(cur), "Habit", 3, 0, 0) })
	mustPanic(t, "blossom 8", "habit is 0 to 2", func() { Plant(cross(cur), "Blossom", 0, 8, 0) })
	mustPanic(t, "leaf 4", "habit is 0 to 2", func() { Plant(cross(cur), "Leaf", 0, 0, 4) })
	mustPanic(t, "negative habit", "habit is 0 to 2", func() { Plant(cross(cur), "Neg", -1, 0, 0) })
	Plant(cross(cur), "Rose-1's tree", 2, 7, 3) // hyphen, apostrophe and digits are fine

	// one tree carries only so many cuttings
	testing.SetRealm(testing.NewUserRealm(addr("grafter4")))
	grafter := Plant(cross(cur), "Four cuttings", 1, 2, 3)
	setHeight(200000 + 30000) // fully grown: generation 7, graft at bound 6 on generation 3 to 5 wood
	testing.SetRealm(testing.NewUserRealm(addr("grafter4")))
	tr := get(grafter)
	host := growth.Grow(growth.Tree{Seed: tr.seed, Habit: tr.habit, Age: 7, Elong: 1000})
	var stocks []int
	for _, s := range host.Segments {
		if s.Step == 5 && s.Kind == 1 && len(stocks) < 5 {
			stocks = append(stocks, s.ID)
		}
	}
	if len(stocks) < 5 {
		t.Fatalf("only %d branches of generation 5", len(stocks))
	}
	for i := 0; i < 4; i++ {
		Graft(cross(cur), grafter, stocks[i], 1+i, anyBranch(t, 1+i))
	}
	mustPanic(t, "a fifth cutting", "at most", func() { Graft(cross(cur), grafter, stocks[4], 5, anyBranch(t, 5)) })
	if len(get(grafter).grafts) != 4 {
		t.Errorf("expected 4 cuttings, have %d", len(get(grafter).grafts))
	}
	Prune(cross(cur), grafter)
	if len(get(grafter).live()) != 3 || len(get(grafter).grafts) != 4 {
		t.Errorf("prune did not mark a cutting removed")
	}
	Graft(cross(cur), grafter, stocks[4], 5, anyBranch(t, 5)) // room again
	mustPanic(t, "a fifth live cutting after a prune", "at most", func() { Graft(cross(cur), grafter, stocks[3], 5, anyBranch(t, 5)) })
}

// Prune removes the newest cutting and leaves the older ones exactly as they were.
func TestPruneRemovesTheNewest(cur realm, t *testing.T) {
	setHeight(300000)
	testing.SetRealm(testing.NewUserRealm(addr("pruner")))
	id := Plant(cross(cur), "Pruner", 1, 2, 3)
	setHeight(300000 + 30000)
	testing.SetRealm(testing.NewUserRealm(addr("pruner")))
	tr := get(id)
	host := growth.Grow(growth.Tree{Seed: tr.seed, Habit: tr.habit, Age: 7, Elong: 1000})
	var stocks []int
	for _, s := range host.Segments {
		if s.Step == 5 && s.Kind == 1 && len(stocks) < 2 {
			stocks = append(stocks, s.ID)
		}
	}
	mustPanic(t, "prune with nothing bound", "no cutting", func() { Prune(cross(cur), id) })
	mustPanic(t, "a tree grafted from itself", "itself", func() { Graft(cross(cur), id, stocks[0], id, 5) })
	Graft(cross(cur), id, stocks[0], 1, anyBranch(t, 1))
	one := growth.Canon(growth.Grow(growthTree(get(id), testingHeight())))
	older := *get(id).grafts[0]
	Graft(cross(cur), id, stocks[1], 2, anyBranch(t, 2))
	if !strings.Contains(Spread(2), "Pruner") {
		t.Errorf("tree 2 should list the tree")
	}
	Prune(cross(cur), id)
	if growth.Canon(growth.Grow(growthTree(get(id), testingHeight()))) != one || *get(id).grafts[0] != older {
		t.Errorf("prune changed more than the newest cutting: %s", TreeJSON(id))
	}
	if g := get(id).grafts; len(g) != 2 || g[1].pruned != 330000 || !strings.HasSuffix(TreeJSON(id), `"height":330000,"prunedAt":330000}]}`) {
		t.Errorf("the pruned cutting is not on record: %s", TreeJSON(id))
	}
	if strings.Contains(Spread(2), "Pruner") || !strings.Contains(Spread(1), "Pruner") {
		t.Errorf("the lists of limbs are wrong after a prune")
	}
}

// Two seedlings raised in the same block get different seeds.
func TestSeedsDiffer(cur realm, t *testing.T) {
	setHeight(400000)
	testing.SetRealm(testing.NewUserRealm(addr("twin")))
	a := Plant(cross(cur), "One", 1, 2, 3)
	testing.SetRealm(testing.NewUserRealm(addr("twin2")))
	b := Plant(cross(cur), "Two", 1, 2, 3)
	if get(a).seed == get(b).seed || get(a).seed == 0 {
		t.Errorf("seeds %d and %d", get(a).seed, get(b).seed)
	}
}

// Pages answer for any path without a panic, and say what is true.
func TestPages(cur realm, t *testing.T) {
	setHeight(100000)
	home := Render("")
	if !strings.Contains(home, "# Budwood") || !strings.Contains(home, "founder") {
		t.Errorf("the orchard page is missing its heading")
	}
	page := Render("tree/1")
	if !strings.Contains(page, "![White founder](data:image/svg+xml;base64,") || !strings.Contains(page, "A founder tree") {
		t.Errorf("tree page: %s", page[:200])
	}
	for _, p := range []string{"tree/999999", "tree/abc", "tree/-1", "tree/", "page/0", "page/abc", "page/99999999", "variety/x", "variety/0", "../x", "tree/1/../2", "x"} {
		out := Render(p)
		if !strings.Contains(out, "Not found") && !strings.Contains(out, "# Budwood") {
			t.Errorf("path %q gave %.60s", p, out)
		}
	}
	if !strings.Contains(Render("page/2"), "Page 2 of") {
		t.Errorf("page 2 of the orchard is missing")
	}
	if !strings.Contains(TreeJSON(1), `"founder":true`) {
		t.Errorf("tree json: %s", TreeJSON(1))
	}
}

// The web app reads the orchard in pages and where a tree's cuttings went, not one tree at a time.
func TestListAndSpread(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("listdonor")))
	donor := Plant(cross(cur), "List Donor", 0, 1, 1)
	testing.SetRealm(testing.NewUserRealm(addr("listtaker")))
	taker := Plant(cross(cur), "List Taker", 2, 3, 2)
	setHeight(100500)
	tstock := firstStock(t, taker, nil)
	Graft(cross(cur), taker, tstock, donor, anyBranch(t, donor))

	page := List(0, 100) // the cap is one page
	if n := strings.Count(page, `"seed":`) - strings.Count(page, `"from":`); n != MaxPage {
		t.Errorf("a page holds %d trees, want the cap of %d", n, MaxPage)
	}
	if !strings.HasPrefix(page, `{"total":`+itoa(Count())+`,"height":100500,"trees":[{"id":`+itoa(Count())+`,`) {
		t.Errorf("the newest tree does not come first: %.120s", page)
	}
	if !strings.Contains(page, TreeJSON(taker)) {
		t.Errorf("a listed tree differs from TreeJSON")
	}
	if tail := List(Count()-3, 10); strings.Count(tail, `"seed":`) != 3 || !strings.Contains(tail, `"id":1,`) {
		t.Errorf("the last page: %.200s", tail)
	}
	if end := List(Count(), 5); !strings.HasSuffix(end, `"trees":[]}`) {
		t.Errorf("a page past the end: %s", end)
	}
	if List(-5, -5) != `{"total":`+itoa(Count())+`,"height":100500,"trees":[]}` {
		t.Errorf("negative paging is not read as zero")
	}

	sp := Spread(donor)
	if sp != `{"donor":`+itoa(donor)+`,"trees":[{"id":`+itoa(taker)+`,"name":"List Taker","owner":"`+addr("listtaker").String()+`","cuttings":1}],"cutShort":false}` {
		t.Errorf("spread: %s", sp)
	}
	if none := Spread(taker); none != `{"donor":`+itoa(taker)+`,"trees":[],"cutShort":false}` {
		t.Errorf("spread of a tree nobody took from: %s", none)
	}
}

// Over everything the tests above have done: no tree started above the third
// generation unless a grower signed an offer for it, and every index agrees.
// This file runs last.
func TestNoTreeStartsHighWithoutASignedOffer(t *testing.T) {
	byOffer := map[int]*offer{}
	offers.Iterate("", "", func(_ string, v any) bool {
		o := v.(*offer)
		if o.state == offerAccepted {
			if byOffer[o.taken] != nil {
				t.Errorf("tree %d came from two offers", o.taken)
			}
			byOffer[o.taken] = o
		} else if o.taken != 0 {
			t.Errorf("offer %d grew a tree without being accepted", o.id)
		}
		if open := get(o.tree).offer == o.id; open != (o.state == offerOpen) || table.Has(key(o.id)) != (o.state == offerOpen && o.to == "") {
			t.Errorf("offer %d and its indexes disagree", o.id)
		}
		if get(o.tree).founder {
			t.Errorf("a founder left a cutting: offer %d", o.id)
		}
		return false
	})
	gifts, children := 0, 0
	for id := 1; id < nextID; id++ {
		tr := get(id)
		age, _ := growth.AgeAt(tr.born - tr.plantedAt)
		o := byOffer[id]
		switch {
		case tr.founder:
			continue
		case tr.parent == 0:
			if age != 1 || tr.wish != 0 || tr.giver != "" || o != nil {
				t.Errorf("seedling %d: %s", id, came(id))
			}
			continue
		case o == nil:
			if age != 3 || tr.wish != 0 || tr.giver != "" {
				t.Errorf("cut %d: %s", id, came(id))
			}
		default:
			gifts++
			if age != o.gen || age < 4 || age > 5 || tr.wish != o.wish || tr.wish < 1 || tr.wish > 8 || tr.giver != get(o.tree).owner || tr.parent != o.tree || tr.seed != o.seed || tr.owner == tr.giver {
				t.Errorf("gift %d: %s", id, came(id))
			}
		}
		children++
		p := get(tr.parent)
		if !kin.Has(key(p.id)+"/"+key(id)) || tr.depth != p.depth+1 || tr.variety != p.variety || tr.name != p.name || tr.seed != growth.CuttingSeed(p.seed, tr.branch) {
			t.Errorf("tree %d and its parent disagree: %s", id, came(id))
		}
	}
	if kin.Size() != children || gifts != len(byOffer) || gifts == 0 {
		t.Errorf("%d children indexed for %d, %d gifts for %d accepted offers", kin.Size(), children, gifts, len(byOffer))
	}
	growers.Iterate("", "", func(a string, v any) bool {
		if g := v.(*grower); g.trees > MaxPerOwner || g.tableAccepts > 1+g.accepted {
			t.Errorf("%s: %d trees, %d table accepts, %d accepted", a, g.trees, g.tableAccepts, g.accepted)
		}
		return false
	})
}
