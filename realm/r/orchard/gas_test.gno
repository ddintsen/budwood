package orchard

import (
	"testing"

	"gno.land/p/budwood/growth"
)

// Gas figures. Run `gno test . -v -run TestGas` and read each "--- GAS" line.
// A test's gas includes its setup, so every measured step has a setup test
// beside it (or TestGasNothing): subtract. Setups write trees directly, in the
// shape the calls write them, so that they cost little. Query limit
// 3,000,000,000; block limit 3,000,000,000.

func TestGasNothing(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gasnothing")))
}

// cut is a tree taken from another, written directly.
func cut(owner address, from *tree) *tree {
	t := sprout(owner, from, 5, growth.CuttingSeed(from.seed, 5), from.habit, from.blossom, from.leaf, cutStart)
	add(t)
	return t
}

func gasAddr(tag string, i int) address { return addr(tag + itoa(i/MaxPerOwner)) }

// cutChain is the last of n cuts, each taken from the one before.
func cutChain(tag string, founder, n int) *tree {
	t := get(founder)
	for i := 0; i < n; i++ {
		t = cut(gasAddr(tag, i), t)
	}
	return t
}

// widen gives root n children.
func widen(tag string, root *tree, n int) {
	for i := 0; i < n; i++ {
		cut(gasAddr(tag, i), root)
	}
}

// setAside writes an open offer of a tree.
func setAside(t *tree, to address) *offer {
	o := &offer{id: nextOffer, tree: t.id, branch: 5, seed: growth.CuttingSeed(t.seed, 5), habit: t.habit, blossom: t.blossom, leaf: t.leaf, gen: 5, to: to, wish: 8, height: testingHeight()}
	nextOffer++
	offers.Set(key(o.id), o)
	if to == "" {
		table.Set(key(o.id), o)
	}
	t.offer = o.id
	return o
}

// bind writes a limb cut from donor onto t.
func bind(t, donor *tree, at, bound int) {
	t.grafts = append(t.grafts, &graft{from: donor.id, branch: 5, at: at, bound: bound, seed: growth.CuttingSeed(donor.seed, 5), habit: donor.habit, blossom: donor.blossom, leaf: donor.leaf, height: testingHeight()})
	spread.Set(key(donor.id)+"/"+key(t.id), true)
	getVariety(donor.variety).limbs++
	record(donor.variety, t.id, len(t.grafts)-1)
}

func TestGasPlant(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gasplanter")))
	Plant(cross(cur), "Gas tree", 1, 2, 3)
}

// Take from fully grown trees of the three habits: the donor test grows six generations.
func TestGasTakeUpright(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gastake1")))
	Take(cross(cur), 1, 5)
}

func TestGasTakeSpreading(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gastake2")))
	Take(cross(cur), 2, 5)
}

func TestGasTakeWeeping(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gastake3")))
	Take(cross(cur), 3, 5)
}

// Offer from a fully grown tree of the spreading habit.
func grownGiver(tag string) *tree {
	setHeight(100000)
	tr := cut(addr(tag), get(2))
	setHeight(130000)
	return tr
}

func TestGasOfferSetup(cur realm, t *testing.T) {
	grownGiver("gasoffer1")
	testing.SetRealm(testing.NewUserRealm(addr("gasoffer1")))
}

func TestGasOffer(cur realm, t *testing.T) {
	tr := grownGiver("gasoffer2")
	testing.SetRealm(testing.NewUserRealm(addr("gasoffer2")))
	Offer(cross(cur), tr.id, 5, "", 1)
}

func TestGasAcceptSetup(cur realm, t *testing.T) {
	tr := grownGiver("gasacc1")
	setAside(tr, "")
	testing.SetRealm(testing.NewUserRealm(addr("gasacc1taker")))
}

func TestGasAccept(cur realm, t *testing.T) {
	tr := grownGiver("gasacc2")
	o := setAside(tr, "")
	testing.SetRealm(testing.NewUserRealm(addr("gasacc2taker")))
	Accept(cross(cur), o.id)
}

func TestGasWithdraw(cur realm, t *testing.T) { // subtract TestGasAcceptSetup
	tr := grownGiver("gasacc3")
	o := setAside(tr, "")
	testing.SetRealm(testing.NewUserRealm(addr("gasacc3")))
	Withdraw(cross(cur), o.id)
}

// Prune on a tree with all twelve records, four of them live.
func fullRecords(tag string) *tree {
	tr := grownGiver(tag)
	for i := 0; i < MaxRecords; i++ {
		bind(tr, get(1), 5, 2)
		if i < MaxRecords-4 {
			tr.grafts[i].pruned = testingHeight()
		}
	}
	return tr
}

func TestGasPruneSetup(cur realm, t *testing.T) {
	fullRecords("gasprune1")
	testing.SetRealm(testing.NewUserRealm(addr("gasprune1")))
}

func TestGasPrune(cur realm, t *testing.T) {
	tr := fullRecords("gasprune2")
	testing.SetRealm(testing.NewUserRealm(addr("gasprune2")))
	Prune(cross(cur), tr.id)
}

func TestGasHandsSetup(t *testing.T) {
	setHeight(100000)
	cutChain("gha", 3, MaxHands+2)
}

func TestGasHandsAtTheCap(t *testing.T) {
	setHeight(100000)
	tr := cutChain("ghb", 3, MaxHands+2)
	if len(Hands(tr.id)) < 1000 {
		t.Errorf("short")
	}
}

// A line of exactly a hundred trees, none with a child of its own: the most that is walked.
func hundred(tag string) *tree {
	setHeight(100000)
	root := cut(addr(tag+"root"), get(3))
	widen(tag, root, MaxLine)
	return root
}

func TestGasLineSetup(t *testing.T) { hundred("gla") }

func TestGasLineAtTheCap(t *testing.T) {
	root := hundred("glb")
	if len(Line(root.id)) < 5000 {
		t.Errorf("short")
	}
}

func fullPageOfOffers(tag string) {
	setHeight(100000)
	for i := 0; i < MaxPage; i++ {
		setAside(cut(gasAddr(tag, i), get(3)), "")
	}
}

func TestGasTableSetup(t *testing.T) { fullPageOfOffers("gta") }

func TestGasTable(t *testing.T) {
	fullPageOfOffers("gtb")
	if len(Table(0, MaxPage)) < 5000 {
		t.Errorf("short")
	}
}

func TestGasList(t *testing.T) { // subtract TestGasNothing
	setHeight(100000)
	if len(List(0, MaxPage)) < 5000 {
		t.Errorf("short")
	}
}

func TestGasVariety(t *testing.T) { // subtract TestGasNothing
	setHeight(100000)
	if len(Variety(3, 0, MaxPage)) < 3000 {
		t.Errorf("short")
	}
}

func TestGasVarietyPage(t *testing.T) {
	setHeight(100000)
	if len(Render("variety/3")) < 2000 {
		t.Errorf("short page")
	}
}

func TestGasTablePage(t *testing.T) {
	setHeight(100000)
	if len(Render("table")) < 2000 {
		t.Errorf("short page")
	}
}

func TestGasRenderHome(t *testing.T) {
	setHeight(100000)
	if len(Render("")) < 100 {
		t.Errorf("short page")
	}
}

func TestGasRenderFounderTree(t *testing.T) { // a grown tree with no graft, and a line of a hundred
	setHeight(100000)
	if len(Render("tree/3")) < 1000 {
		t.Errorf("short page")
	}
}

func TestGasRenderSapling(cur realm, t *testing.T) { // a tree one block old
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gassapling")))
	id := Plant(cross(cur), "Sapling", 1, 2, 3)
	if len(Render("tree/"+itoa(id))) < 1000 {
		t.Errorf("short page")
	}
}

// The two heaviest trees found for the growth rules (see p/growth): the longest
// picture, with four cuttings, and the most wood and flowers, with none. Here
// they stand as seedlings, fully grown.
var longest = []growth.Graft{
	{On: 0, At: 26, Bound: 3, Seed: 872480328, Habit: 2, Blossom: 3, Leaf: 2},
	{On: 0, At: 89, Bound: 4, Seed: 2072467616, Habit: 2, Blossom: 3, Leaf: 3},
	{On: 0, At: 438, Bound: 5, Seed: 3435997208, Habit: 2, Blossom: 4, Leaf: 0},
	{On: 0, At: 406, Bound: 5, Seed: 4178156120, Habit: 1, Blossom: 5, Leaf: 2},
}

func worstTree(who string, seed uint32, habit, blossom, leaf int, limbs []growth.Graft) *tree {
	setHeight(100000)
	tr := &tree{owner: addr(who), name: who, seed: seed, habit: habit, blossom: blossom, leaf: leaf, plantedAt: 100000, born: 100000}
	add(tr)
	setHeight(130000)
	for _, g := range limbs {
		tr.grafts = append(tr.grafts, &graft{from: 1, branch: 5, at: g.At, bound: g.Bound, seed: g.Seed, habit: g.Habit, blossom: g.Blossom, leaf: g.Leaf, height: 130000})
		spread.Set(key(1)+"/"+key(tr.id), true)
		getVariety(1).limbs++
		record(1, tr.id, len(tr.grafts)-1)
	}
	return tr
}

func longestTree(who string) *tree { return worstTree(who, 2764023263, 0, 2, 1, longest) }

func fullestTree(who string) *tree { return worstTree(who, 1685522416, 1, 6, 1, nil) }

func drawn(t *testing.T, tr *tree, atLeast int) {
	page := Render("tree/" + itoa(tr.id))
	if len(page) < atLeast {
		t.Errorf("short page")
	}
	t.Logf("tree page: %d bytes", len(page))
}

func TestGasLongestPageSetup(t *testing.T) { longestTree("gaslonga") }

func TestGasLongestPage(t *testing.T) { drawn(t, longestTree("gaslongb"), 60000) }

// the four cuttings of the longest picture all take
func TestGasLongestGrow(t *testing.T) {
	tr := longestTree("gaslongc")
	if len(growth.Grow(growthTree(tr, testingHeight())).Unions) != 4 {
		t.Errorf("the four cuttings are not all drawn")
	}
}

func TestGasFullestPageSetup(t *testing.T) { fullestTree("gasfulla") }

func TestGasFullestPage(t *testing.T) { drawn(t, fullestTree("gasfullb"), 50000) }

func TestGasMarkSetup(t *testing.T) { longestTree("gasmarka") }

func TestGasMark(t *testing.T) {
	longestTree("gasmarkb")
	if len(Mark(addr("gasmarkb"))) < 40000 {
		t.Errorf("short picture")
	}
}

// Take from the tree with the most wood: the heaviest donor test.
func TestGasTakeFullestSetup(cur realm, t *testing.T) {
	fullestTree("gasfullc")
	testing.SetRealm(testing.NewUserRealm(addr("gasfulltaker1")))
}

func TestGasTakeFullest(cur realm, t *testing.T) {
	tr := fullestTree("gasfulld")
	testing.SetRealm(testing.NewUserRealm(addr("gasfulltaker2")))
	Take(cross(cur), tr.id, 5)
}

// The heaviest tree page: the longest picture with a line of a hundred, fifty
// trees carrying its limbs and a cutting set aside. Hands, which a first tree
// has none of, are measured above.
func heaviest(tag string) *tree {
	tr := longestTree(tag)
	widen(tag+"w", tr, MaxLine)
	for i := 0; i < MaxSpread; i++ {
		bind(cut(gasAddr(tag+"s", i), get(4)), tr, 5, 2)
	}
	setAside(tr, addr(tag+"friend"))
	return tr
}

func TestGasHeaviestPageSetup(t *testing.T) { heaviest("gxa") }

func TestGasHeaviestPage(t *testing.T) { drawn(t, heaviest("gxb"), 75000) }

// one graft at generation 3 (a judge's first minute) and one at generation 6 (a grown tree)
func TestGasGraftEarly(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gasearly")))
	id := Plant(cross(cur), "Early A", 1, 2, 3)
	setHeight(100000 + 30)
	stock := firstStock(t, id, nil)
	Graft(cross(cur), id, stock, 1, anyBranch(t, 1))
}

func TestGasGraftEarlySetup(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gasearly2")))
	id := Plant(cross(cur), "Early B", 1, 2, 3)
	setHeight(100000 + 30)
	firstStock(t, id, nil)
	anyBranch(t, 1)
}

func lateStock(tr *tree) int {
	for _, c := range []int{85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100} {
		if growth.HasBranch(tr.seed, tr.habit, c, 6) {
			return c
		}
	}
	return 0
}

func TestGasGraftLate(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gaslate")))
	id := Plant(cross(cur), "Late A", 1, 2, 3)
	setHeight(100000 + 30000)
	Graft(cross(cur), id, lateStock(get(id)), 1, 5)
}

func TestGasGraftLateSetup(cur realm, t *testing.T) {
	setHeight(100000)
	testing.SetRealm(testing.NewUserRealm(addr("gaslate2")))
	id := Plant(cross(cur), "Late B", 1, 2, 3)
	setHeight(100000 + 30000)
	lateStock(get(id))
}
