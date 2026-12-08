package orchard

import (
	"chain"
	"strings"
	"testing"

	"gno.land/p/budwood/growth"
)

// Cuttings: cut, left, accepted, withdrawn; wishes, the line and the table.
// SetRealm only counts for the frame that calls it, so every test calls it itself.

func startsAt(t *testing.T, what string, id, gen int) {
	tr := get(id)
	age, elong := growth.AgeAt(tr.born - tr.plantedAt)
	if age != gen || elong != 0 {
		t.Errorf("%s starts at generation %d (elongation %d), want %d", what, age, elong, gen)
	}
}

// came is everything about a tree that is written once, when it is made.
func came(id int) string {
	t := get(id)
	return strings.Join([]string{t.owner.String(), t.name, u32(t.seed), itoa(t.habit), itoa(t.blossom), itoa(t.leaf), i64(t.plantedAt), i64(t.born),
		itoa(t.variety), itoa(t.depth), itoa(t.parent), itoa(t.branch), t.giver.String(), itoa(t.wish)}, "|")
}

// lineIDs are the trees a Line read lists, in order.
func lineIDs(id int) string {
	list, _ := lineOf(get(id))
	s := ""
	for _, c := range list {
		s += itoa(c.id) + " "
	}
	return s
}

// wishesOf are the wishes a tree holds: the unbroken run of gifts behind it.
func wishesOf(id int) string {
	list, _ := chainOf(get(id))
	s := ""
	for i := 0; i+1 < len(list) && list[i].wish != 0; i++ {
		s += itoa(list[i].wish) + " "
	}
	return s
}

// No tree starts above the third generation without a signed offer, and a gift
// starts at the giver's generation held to the fourth or fifth.
func TestStartingGenerations(cur realm, t *testing.T) {
	setHeight(500000)
	testing.SetRealm(testing.NewUserRealm(addr("sg-breeder")))
	seedling := Plant(cross(cur), "Gen Seedling", 1, 2, 3)
	startsAt(t, "a seedling", seedling, 1)
	mustPanic(t, "offer before a branch has grown", "has not grown", func() { Offer(cross(cur), seedling, 5, "", 1) })
	mustPanic(t, "cut before a branch has grown", "has not grown", func() { Take(cross(cur), seedling, 5) })

	b := anyBranch(t, 3)
	testing.SetRealm(testing.NewUserRealm(addr("sg-cutter")))
	cut := Take(cross(cur), 3, b)
	startsAt(t, "a cut from a grown founder", cut, 3)
	c, f := get(cut), get(3)
	if c.seed != growth.CuttingSeed(f.seed, b) || c.habit != f.habit || c.blossom != f.blossom || c.leaf != f.leaf || c.name != f.name {
		t.Errorf("a cut is not the branch's wood: %s", came(cut))
	}
	if c.variety != 3 || c.parent != 3 || c.branch != b || c.depth != 1 || c.giver != "" || c.wish != 0 || c.born != 500000 || c.owner != addr("sg-cutter") || howOf(c) != "cut" || len(c.grafts) != 0 {
		t.Errorf("a cut records the wrong origin: %s", came(cut))
	}
	testing.SetRealm(testing.NewUserRealm(addr("sg-other")))
	twin := Take(cross(cur), 3, b)
	if get(twin).seed != c.seed {
		t.Errorf("the same branch grew two different trees")
	}
	mustPanic(t, "cut a branch that does not exist", "has not grown", func() { Take(cross(cur), 3, 999999) })
	mustPanic(t, "cut a shoot", "has not grown", func() { Take(cross(cur), 3, 4) })
	mustPanic(t, "cut from no tree", "there is no tree", func() { Take(cross(cur), 424242, 5) })

	// the giver's generation, held to 4 or 5
	cases := []struct {
		after     int64
		giver, to int
		who       string
	}{
		{0, 3, 4, "sg-acc3"},
		{16, 4, 4, "sg-acc4"},
		{92, 5, 5, "sg-acc5"},
		{692, 6, 5, "sg-acc6"},
		{30000, 7, 5, "sg-acc7"},
	}
	for _, tc := range cases {
		setHeight(500000 + tc.after)
		if age, _ := growth.AgeAt(testingHeight() - get(cut).plantedAt); age != tc.giver {
			t.Fatalf("giver is at generation %d, want %d", age, tc.giver)
		}
		wood := anyBranch(t, cut)
		testing.SetRealm(testing.NewUserRealm(addr("sg-cutter")))
		o := Offer(cross(cur), cut, wood, addr(tc.who), 2)
		testing.SetRealm(testing.NewUserRealm(addr(tc.who)))
		got := Accept(cross(cur), o)
		startsAt(t, "a gift from generation "+itoa(tc.giver), got, tc.to)
		g := get(got)
		if g.seed != growth.CuttingSeed(c.seed, wood) || g.seed != getOffer(o).seed || g.parent != cut || g.branch != wood || g.giver != addr("sg-cutter") || g.wish != 2 || g.depth != 2 || g.variety != 3 || howOf(g) != "gift" {
			t.Errorf("a gift records the wrong origin: %s", came(got))
		}
	}
}

// Founders have no owner, so they never give.
func TestFoundersNeverLeaveACutting(cur realm, t *testing.T) {
	setHeight(510000)
	b := anyBranch(t, 1)
	testing.SetRealm(testing.NewUserRealm(addr("founderthief")))
	for id := 1; id <= founders; id++ {
		mustPanic(t, "offer a founder", "not yours", func() { Offer(cross(cur), id, b, "", 1) })
		if get(id).offer != 0 {
			t.Errorf("founder %d has an offer", id)
		}
	}
}

// A gift carries exactly one of the eight wishes, goes to an address or to the
// table, and a tree has one open offer at a time.
func TestOfferRules(cur realm, t *testing.T) {
	setHeight(520000)
	testing.SetRealm(testing.NewUserRealm(addr("or-giver")))
	id := Take(cross(cur), 1, anyBranch(t, 1))
	b := anyBranch(t, id)
	before := table.Size()
	for _, w := range []int{0, 9, -1, 100} {
		w := w
		mustPanic(t, "wish "+itoa(w), "one wish", func() { Offer(cross(cur), id, b, "", w) })
	}
	mustPanic(t, "an address that is not one", "not an address", func() { Offer(cross(cur), id, b, address("g1nonsense"), 1) })
	mustPanic(t, "a name instead of an address", "not an address", func() { Offer(cross(cur), id, b, address(`x","a":"`), 1) })
	mustPanic(t, "an offer to yourself", "for yourself", func() { Offer(cross(cur), id, b, addr("or-giver"), 1) })
	mustPanic(t, "a branch that has not grown", "has not grown", func() { Offer(cross(cur), id, 999999, "", 1) })
	mustPanic(t, "a tree that does not exist", "there is no tree", func() { Offer(cross(cur), 424242, b, "", 1) })
	if table.Size() != before || get(id).offer != 0 {
		t.Fatalf("a refused offer was made")
	}
	for w := 1; w <= 8; w++ {
		testing.SetRealm(testing.NewUserRealm(addr("or-giver")))
		o := Offer(cross(cur), id, b, "", w)
		if getOffer(o).wish != w || get(id).offer != o {
			t.Errorf("wish %d was not kept", w)
		}
		mustPanic(t, "a second open offer", "already has a cutting set aside", func() { Offer(cross(cur), id, b, "", w) })
		mustPanic(t, "a second, named", "already has a cutting set aside", func() { Offer(cross(cur), id, b, addr("or-friend"), w) })
		Withdraw(cross(cur), o)
	}
	if table.Size() != before || get(id).offer != 0 {
		t.Errorf("withdrawn offers stayed out")
	}
	testing.SetRealm(testing.NewUserRealm(addr("or-stranger")))
	mustPanic(t, "offer a tree that is not yours", "not yours", func() { Offer(cross(cur), id, b, "", 1) })
}

// An offer is accepted once, never by its giver, and a named one only by the
// address it names. Only the giver withdraws, and never after it was accepted.
func TestAnOfferIsAcceptedOnce(cur realm, t *testing.T) {
	setHeight(530000)
	testing.SetRealm(testing.NewUserRealm(addr("once-a")))
	a := Take(cross(cur), 2, anyBranch(t, 2))
	b := anyBranch(t, a)
	o := Offer(cross(cur), a, b, addr("once-b"), 4)
	if !strings.Contains(OfferJSON(o), `"state":"open","closedAt":0,"taken":0}`) || !strings.Contains(TreeJSON(a), `"offer":{"id":`+itoa(o)+`,"to":"`+addr("once-b").String()+`","branch":`+itoa(b)+`,"gen":4,"wish":4,"height":530000}`) {
		t.Errorf("open offer: %s\n%s", OfferJSON(o), TreeJSON(a))
	}
	count := Count()
	mustPanic(t, "the giver accepts", "your own cutting", func() { Accept(cross(cur), o) })
	testing.SetRealm(testing.NewUserRealm(addr("once-c")))
	mustPanic(t, "someone else accepts a named offer", "left for someone else", func() { Accept(cross(cur), o) })
	mustPanic(t, "someone else withdraws", "not yours", func() { Withdraw(cross(cur), o) })
	testing.SetRealm(testing.NewUserRealm(addr("once-b")))
	mustPanic(t, "the one it names withdraws", "not yours", func() { Withdraw(cross(cur), o) })
	if Count() != count {
		t.Fatalf("a refused accept grew a tree")
	}
	setHeight(530005)
	testing.SetRealm(testing.NewUserRealm(addr("once-b")))
	got := Accept(cross(cur), o)
	if !strings.Contains(OfferJSON(o), `"state":"accepted","closedAt":530005,"taken":`+itoa(got)+`}`) || !strings.Contains(TreeJSON(a), `"offer":null`) {
		t.Errorf("accepted offer: %s", OfferJSON(o))
	}
	mustPanic(t, "accept twice", "already been accepted", func() { Accept(cross(cur), o) })
	testing.SetRealm(testing.NewUserRealm(addr("once-c")))
	mustPanic(t, "a second taker", "already been accepted", func() { Accept(cross(cur), o) })
	testing.SetRealm(testing.NewUserRealm(addr("once-a")))
	mustPanic(t, "the giver takes it back", "already been accepted", func() { Withdraw(cross(cur), o) })

	// on the table
	o2 := Offer(cross(cur), a, b, "", 5)
	mustPanic(t, "the giver accepts from the table", "your own cutting", func() { Accept(cross(cur), o2) })
	Withdraw(cross(cur), o2)
	mustPanic(t, "withdraw twice", "was withdrawn", func() { Withdraw(cross(cur), o2) })
	testing.SetRealm(testing.NewUserRealm(addr("once-c")))
	mustPanic(t, "accept a withdrawn cutting", "was withdrawn", func() { Accept(cross(cur), o2) })
	mustPanic(t, "accept nothing", "no cutting offer", func() { Accept(cross(cur), 999999) })
	mustPanic(t, "accept offer zero", "no cutting offer", func() { Accept(cross(cur), 0) })
	mustPanic(t, "withdraw nothing", "no cutting offer", func() { Withdraw(cross(cur), -3) })
	if !strings.Contains(OfferJSON(o2), `"state":"withdrawn","closedAt":530005,"taken":0}`) {
		t.Errorf("withdrawn offer: %s", OfferJSON(o2))
	}

	// a full address and a full orchard refuse a gift, and the offer stays open
	testing.SetRealm(testing.NewUserRealm(addr("once-a")))
	o3 := Offer(cross(cur), a, b, addr("once-full"), 6)
	for i := 0; i < MaxPerOwner; i++ {
		testing.SetRealm(testing.NewUserRealm(addr("once-full")))
		Take(cross(cur), 2, anyBranch(t, 2))
	}
	testing.SetRealm(testing.NewUserRealm(addr("once-full")))
	mustPanic(t, "a seventh tree by gift", "at most 6 trees", func() { Accept(cross(cur), o3) })
	mustPanic(t, "a seventh tree by cut", "at most 6 trees", func() { Take(cross(cur), 2, 5) })
	mustPanic(t, "a seventh tree by seed", "at most 6 trees", func() { Plant(cross(cur), "Full Hands", 0, 0, 0) })
	testing.SetRealm(testing.NewUserRealm(addr("once-a")))
	Withdraw(cross(cur), o3)
	o4 := Offer(cross(cur), a, b, addr("once-d"), 6)
	old := treeLimit
	treeLimit = Count()
	testing.SetRealm(testing.NewUserRealm(addr("once-d")))
	mustPanic(t, "a gift into a full orchard", "orchard is full", func() { Accept(cross(cur), o4) })
	mustPanic(t, "a cut into a full orchard", "orchard is full", func() { Take(cross(cur), 2, 5) })
	treeLimit = old
	if getOffer(o4).state != offerOpen || get(a).offer != o4 {
		t.Errorf("a refused accept closed the offer")
	}
	Accept(cross(cur), o4)
}

// The table keeps itself: an address accepts from it while its accepts from the
// table are fewer than one plus the cuttings of its own that others accepted.
func TestTableRule(cur realm, t *testing.T) {
	setHeight(540000)
	var lying []int
	for i := 0; i < 5; i++ {
		testing.SetRealm(testing.NewUserRealm(addr("tr-giver" + itoa(i))))
		id := Take(cross(cur), 4, anyBranch(t, 4))
		lying = append(lying, Offer(cross(cur), id, anyBranch(t, id), "", 1))
	}
	testing.SetRealm(testing.NewUserRealm(addr("tr-named")))
	named := Take(cross(cur), 4, anyBranch(t, 4))
	forNew := Offer(cross(cur), named, anyBranch(t, named), addr("tr-new"), 2)

	if !strings.HasSuffix(Grower(addr("tr-new")), `"trees":0,"first":0,"seedling":0,"tableAccepts":0,"accepted":0,"mayTakeFromTable":true}`) {
		t.Errorf("a newcomer: %s", Grower(addr("tr-new")))
	}
	testing.SetRealm(testing.NewUserRealm(addr("tr-new")))
	first := Accept(cross(cur), lying[0]) // a newcomer takes one freely
	mustPanic(t, "a second from the table", "take one, leave one", func() { Accept(cross(cur), lying[1]) })
	Accept(cross(cur), forNew) // a cutting left for you is not the table's
	Take(cross(cur), 4, 5)     // nor is a cut
	mustPanic(t, "still one", "take one, leave one", func() { Accept(cross(cur), lying[1]) })

	// leaving is not enough: someone must accept
	o := Offer(cross(cur), first, anyBranch(t, first), "", 3)
	mustPanic(t, "leaving alone", "take one, leave one", func() { Accept(cross(cur), lying[1]) })
	Withdraw(cross(cur), o)
	o = Offer(cross(cur), first, anyBranch(t, first), "", 3)
	if !strings.Contains(Grower(addr("tr-new")), `"tableAccepts":1,"accepted":0,"mayTakeFromTable":false}`) {
		t.Errorf("after one: %s", Grower(addr("tr-new")))
	}
	testing.SetRealm(testing.NewUserRealm(addr("tr-m")))
	Accept(cross(cur), o)
	testing.SetRealm(testing.NewUserRealm(addr("tr-new")))
	Accept(cross(cur), lying[1]) // someone took yours: one more
	mustPanic(t, "and no more", "take one, leave one", func() { Accept(cross(cur), lying[2]) })

	// a cutting accepted by name counts as accepted too
	o = Offer(cross(cur), first, anyBranch(t, first), addr("tr-m2"), 4)
	testing.SetRealm(testing.NewUserRealm(addr("tr-m2")))
	Accept(cross(cur), o)
	testing.SetRealm(testing.NewUserRealm(addr("tr-new")))
	Accept(cross(cur), lying[2])
	mustPanic(t, "and no more again", "take one, leave one", func() { Accept(cross(cur), lying[3]) })
	if !strings.Contains(Grower(addr("tr-new")), `"trees":5,"first":`+itoa(first)+`,"seedling":0,"tableAccepts":3,"accepted":2,"mayTakeFromTable":false}`) {
		t.Errorf("after three: %s", Grower(addr("tr-new")))
	}
}

// Table lists the open offers left for a stranger, newest first, in pages.
func TestTheTable(cur realm, t *testing.T) {
	setHeight(550000)
	before := table.Size()
	var lying []int
	for i := 0; i < MaxPage+3; i++ {
		testing.SetRealm(testing.NewUserRealm(addr("tb-giver" + itoa(i/6))))
		id := Take(cross(cur), 5, anyBranch(t, 5))
		lying = append(lying, Offer(cross(cur), id, anyBranch(t, id), "", 1+i%8))
	}
	testing.SetRealm(testing.NewUserRealm(addr("tb-named")))
	id := Take(cross(cur), 5, anyBranch(t, 5))
	hidden := Offer(cross(cur), id, anyBranch(t, id), addr("tb-friend"), 1)

	total := before + MaxPage + 3
	page := Table(0, 1000)
	newest := lying[len(lying)-1]
	if !strings.HasPrefix(page, `{"total":`+itoa(total)+`,"height":550000,"offers":[`+OfferJSON(newest)+`,`+OfferJSON(lying[len(lying)-2])) {
		t.Errorf("the newest offer does not come first: %.300s", page)
	}
	if n := strings.Count(page, `"state":"open"`); n != MaxPage {
		t.Errorf("a page holds %d offers, want %d", n, MaxPage)
	}
	if strings.Contains(page, OfferJSON(hidden)) {
		t.Errorf("an offer to an address lies on the table")
	}
	if p := Table(1, 1); p != `{"total":`+itoa(total)+`,"height":550000,"offers":[`+OfferJSON(lying[len(lying)-2])+`]}` {
		t.Errorf("second place: %s", p)
	}
	if p := Table(total, 5); !strings.HasSuffix(p, `"offers":[]}`) {
		t.Errorf("past the end: %.200s", p)
	}
	if p := Table(-1, -1); !strings.HasSuffix(p, `"offers":[]}`) {
		t.Errorf("negative paging: %.200s", p)
	}
	testing.SetRealm(testing.NewUserRealm(addr("tb-taker")))
	Accept(cross(cur), newest)
	if table.Size() != total-1 || strings.Contains(Table(0, 3), `{"id":`+itoa(newest)+`,"tree"`) {
		t.Errorf("an accepted cutting stayed on the table")
	}
	home := Render("")
	if !strings.Contains(home, "## On the table") || !strings.Contains(home, "Offer "+itoa(lying[len(lying)-2])+": ") || !strings.Contains(home, "with the wish: ") || !strings.Contains(home, "The whole table") {
		t.Errorf("the front page does not show the table")
	}
	if whole := Render("table"); !strings.Contains(whole, "# The table") || strings.Count(whole, "- Offer ") != MaxPage || !strings.Contains(whole, "Page 1 of") {
		t.Errorf("the table page: %.300s", whole)
	}
	if two := Render("table/2"); !strings.Contains(two, "Page 2 of") || !strings.Contains(two, "- Offer ") {
		t.Errorf("table page 2: %.300s", two)
	}
}

// An address raises one seedling, and a variety's name is taken once.
func TestOneSeedlingAndOneName(cur realm, t *testing.T) {
	setHeight(560000)
	testing.SetRealm(testing.NewUserRealm(addr("name-a")))
	cut := Take(cross(cur), 6, anyBranch(t, 6))
	id := Plant(cross(cur), "Morning Plum", 0, 0, 0) // a cut first does not use up the seedling
	mustPanic(t, "a second seedling", "raised its seedling", func() { Plant(cross(cur), "Evening Plum", 0, 0, 0) })
	testing.SetRealm(testing.NewUserRealm(addr("name-b")))
	for _, taken := range []string{"Morning Plum", "morning plum", "MORNING PLUM", "White founder", "white FOUNDER"} {
		taken := taken
		mustPanic(t, "a taken name "+taken, "already has that name", func() { Plant(cross(cur), taken, 0, 0, 0) })
	}
	mustPanic(t, "two spaces", "two in a row", func() { Plant(cross(cur), "Morning  Plum", 0, 0, 0) })
	// the name travels with the wood
	setHeight(560040)
	testing.SetRealm(testing.NewUserRealm(addr("name-b")))
	child := Take(cross(cur), id, anyBranch(t, id))
	if get(child).name != "Morning Plum" || get(child).variety != id || get(cut).name != get(6).name || get(cut).variety != 6 {
		t.Errorf("the name did not travel: %s, %s", came(child), came(cut))
	}
}

// A tree some gifts deep holds the wishes of every hand before it, newest first;
// a cut or a seedling carries none, and a cut breaks the run.
func TestWishesAccumulateAndACutBreaksThem(cur realm, t *testing.T) {
	setHeight(570000)
	testing.SetRealm(testing.NewUserRealm(addr("w-a")))
	a := Take(cross(cur), 7, anyBranch(t, 7))
	oa := Offer(cross(cur), a, anyBranch(t, a), addr("w-b"), 1)
	testing.SetRealm(testing.NewUserRealm(addr("w-b")))
	b := Accept(cross(cur), oa)
	setHeight(570001)
	testing.SetRealm(testing.NewUserRealm(addr("w-b")))
	ob := Offer(cross(cur), b, anyBranch(t, b), addr("w-c"), 2)
	testing.SetRealm(testing.NewUserRealm(addr("w-c")))
	c := Accept(cross(cur), ob)
	setHeight(570002)
	testing.SetRealm(testing.NewUserRealm(addr("w-c")))
	oc := Offer(cross(cur), c, anyBranch(t, c), addr("w-d"), 8)
	testing.SetRealm(testing.NewUserRealm(addr("w-d")))
	d := Accept(cross(cur), oc)
	if w := wishesOf(d); w != "8 2 1 " {
		t.Errorf("three gifts deep holds %q", w)
	}
	want := `{"tree":` + itoa(d) + `,"height":570002,"hands":[` +
		hand(c, addr("w-c").String(), 570001, d, 570002, "gift", 8) + "," +
		hand(b, addr("w-b").String(), 570000, c, 570001, "gift", 2) + "," +
		hand(a, addr("w-a").String(), 570000, b, 570000, "gift", 1) + "," +
		hand(7, "", get(7).born, a, 570000, "cut", 0) + `],"cutShort":false}`
	if got := Hands(d); got != want {
		t.Errorf("hands:\n%s\n%s", got, want)
	}
	if w := wishesOf(a); w != "" || get(a).wish != 0 || get(a).giver != "" {
		t.Errorf("a cut carries a wish %q", w)
	}
	if Hands(7) != `{"tree":7,"height":570002,"hands":[],"cutShort":false}` {
		t.Errorf("a founder has hands: %s", Hands(7))
	}

	// a cut from the gifted tree carries none and breaks the run; a gift after it starts again
	testing.SetRealm(testing.NewUserRealm(addr("w-e")))
	e := Take(cross(cur), d, anyBranch(t, d))
	if get(e).wish != 0 || get(e).giver != "" || wishesOf(e) != "" || !strings.Contains(TreeJSON(e), `"how":"cut"`) || !strings.Contains(TreeJSON(e), `"giver":"","wish":0,`) {
		t.Errorf("a cut kept a wish: %s", TreeJSON(e))
	}
	oe := Offer(cross(cur), e, anyBranch(t, e), addr("w-f"), 4)
	testing.SetRealm(testing.NewUserRealm(addr("w-f")))
	f := Accept(cross(cur), oe)
	if w := wishesOf(f); w != "4 " {
		t.Errorf("after a cut the run is %q", w)
	}
	if n := strings.Count(Hands(f), `"how":`); n != 6 {
		t.Errorf("every hand is still named, %d of 6: %s", n, Hands(f))
	}
	if !strings.Contains(TreeJSON(f), `"how":"gift"`) || !strings.Contains(TreeJSON(f), `"giver":"`+addr("w-e").String()+`","wish":4,`) {
		t.Errorf("gift json: %s", TreeJSON(f))
	}

	// a seedling carries none
	testing.SetRealm(testing.NewUserRealm(addr("w-g")))
	g := Plant(cross(cur), "No Wish", 1, 1, 1)
	if get(g).wish != 0 || get(g).giver != "" || !strings.Contains(TreeJSON(g), `"how":"seedling"`) {
		t.Errorf("a seedling carries a wish: %s", TreeJSON(g))
	}

	page := Render("tree/" + itoa(d))
	for _, s := range []string{"Born at block 570002", "with the wish: a safe road.", "## Hands before this tree", "1. A gift from ", "with the wish: a new start.", "3. A gift from ", "with the wish: a long spring.", "4. A cut from ", "planted by the realm", "## Its line", "2 trees have grown from this one by a cut or a gift, the farthest 2 hands away."} {
		if !strings.Contains(page, s) {
			t.Errorf("the page of a gift lacks %q", s)
		}
	}
}

func hand(tree int, owner string, born int64, child int, passed int64, how string, wish int) string {
	return `{"tree":` + itoa(tree) + `,"owner":"` + owner + `","born":` + i64(born) + `,"child":` + itoa(child) + `,"passed":` + i64(passed) + `,"how":"` + how + `","wish":` + itoa(wish) + `}`
}

// A cut and a gift both enter the line, nearest first; a grafted limb does not.
func TestTheLine(cur realm, t *testing.T) {
	setHeight(580000)
	testing.SetRealm(testing.NewUserRealm(addr("ln-root")))
	root := Plant(cross(cur), "Line Root", 1, 2, 3)
	setHeight(580040)
	if Line(root) != `{"tree":`+itoa(root)+`,"height":580040,"deepest":0,"trees":[],"cutShort":false}` {
		t.Errorf("a new tree has a line: %s", Line(root))
	}
	if !strings.Contains(Render("tree/"+itoa(root)), "No tree has grown from this one by a cut or a gift yet.") {
		t.Errorf("the page does not say the line is empty")
	}
	b := anyBranch(t, root)
	testing.SetRealm(testing.NewUserRealm(addr("ln-b")))
	cut := Take(cross(cur), root, b)
	testing.SetRealm(testing.NewUserRealm(addr("ln-c")))
	deep := Take(cross(cur), cut, anyBranch(t, cut)) // numbered before the root's second child
	testing.SetRealm(testing.NewUserRealm(addr("ln-root")))
	o := Offer(cross(cur), root, b, addr("ln-d"), 3)
	testing.SetRealm(testing.NewUserRealm(addr("ln-d")))
	gift := Accept(cross(cur), o)
	if got := lineIDs(root); got != itoa(cut)+" "+itoa(gift)+" "+itoa(deep)+" " {
		t.Errorf("breadth first: %q", got)
	}
	entry := func(id, parent, depth int, who, how string, wish int) string {
		return `{"id":` + itoa(id) + `,"parent":` + itoa(parent) + `,"depth":` + itoa(depth) + `,"owner":"` + addr(who).String() + `","born":580040,"plantedAt":` + i64(get(id).plantedAt) + `,"how":"` + how + `","wish":` + itoa(wish) + `}`
	}
	want := `{"tree":` + itoa(root) + `,"height":580040,"deepest":2,"trees":[` + entry(cut, root, 1, "ln-b", "cut", 0) + "," + entry(gift, root, 1, "ln-d", "gift", 3) + "," + entry(deep, cut, 2, "ln-c", "cut", 0) + `],"cutShort":false}`
	if got := Line(root); got != want {
		t.Errorf("line:\n%s\n%s", got, want)
	}
	if !strings.Contains(Line(cut), `"deepest":1,"trees":[`+entry(deep, cut, 1, "ln-c", "cut", 0)+`]`) {
		t.Errorf("depth is counted from the tree asked about: %s", Line(cut))
	}
	// a limb is not in the line: it is in Spread
	testing.SetRealm(testing.NewUserRealm(addr("ln-e")))
	host := Take(cross(cur), 8, anyBranch(t, 8))
	Graft(cross(cur), host, firstStock(t, host, nil), root, b)
	if got := lineIDs(root); got != itoa(cut)+" "+itoa(gift)+" "+itoa(deep)+" " {
		t.Errorf("a limb entered the line: %q", got)
	}
	if !strings.Contains(Spread(root), `{"id":`+itoa(host)+`,`) {
		t.Errorf("the limb is not in Spread: %s", Spread(root))
	}
	page := Render("tree/" + itoa(root))
	if !strings.Contains(page, "3 trees have grown from this one by a cut or a gift, the farthest 2 hands away.") || !strings.Contains(page, "1 limb from it") {
		t.Errorf("the page does not sum up the line: %s", page[strings.Index(page, "## Hands"):])
	}
}

// Hands walks at most twelve hands back and Line at most twelve down.
func TestTwelveHands(cur realm, t *testing.T) {
	setHeight(590000)
	chainIDs := []int{}
	from := 1
	for i := 0; i < MaxHands+2; i++ { // founder, then 14 trees: the last is 14 hands from the founder
		testing.SetRealm(testing.NewUserRealm(addr("deep" + itoa(i/6))))
		from = Take(cross(cur), from, anyBranch(t, from))
		chainIDs = append(chainIDs, from)
	}
	twelve, thirteen := chainIDs[MaxHands-1], chainIDs[MaxHands]
	if h := Hands(twelve); strings.Count(h, `"how":`) != MaxHands || !strings.HasSuffix(h, `{"tree":1,"owner":"","born":`+i64(get(1).born)+`,"child":`+itoa(chainIDs[0])+`,"passed":590000,"how":"cut","wish":0}],"cutShort":false}`) {
		t.Errorf("exactly twelve hands: %s", h)
	}
	if h := Hands(thirteen); strings.Count(h, `"how":`) != MaxHands || !strings.HasSuffix(h, `"cutShort":true}`) || strings.Contains(h, `{"tree":1,"owner"`) {
		t.Errorf("thirteen hands: %s", h)
	}
	if !strings.Contains(Render("tree/"+itoa(thirteen)), "The wood goes further back.") || strings.Contains(Render("tree/"+itoa(twelve)), "The wood goes further back.") {
		t.Errorf("the page and the twelve hands")
	}

	root := chainIDs[0] // 13 trees below it
	l := Line(root)
	if strings.Count(l, `"id":`) != MaxHands || !strings.HasPrefix(l, `{"tree":`+itoa(root)+`,"height":590000,"deepest":12,`) || !strings.HasSuffix(l, `"cutShort":true}`) || strings.Contains(l, `{"id":`+itoa(chainIDs[13])+`,`) {
		t.Errorf("line past twelve hands: %s", l)
	}
	l = Line(chainIDs[1]) // exactly twelve below
	if strings.Count(l, `"id":`) != MaxHands || !strings.HasSuffix(l, `"cutShort":false}`) || !strings.Contains(l, `"deepest":12,`) {
		t.Errorf("line of exactly twelve hands: %s", l)
	}
	// the cap on depth does not hide a nearer branch of the line
	testing.SetRealm(testing.NewUserRealm(addr("deep-side")))
	side := Take(cross(cur), root, anyBranch(t, root))
	if l = Line(root); !strings.Contains(l, `{"id":`+itoa(side)+`,"parent":`+itoa(root)+`,"depth":1,`) || !strings.HasSuffix(l, `"cutShort":true}`) {
		t.Errorf("a nearer tree is missing: %s", l)
	}
}

// Line lists at most a hundred trees, the nearest first, and says when it stops.
func TestAHundredTrees(cur realm, t *testing.T) {
	setHeight(600000)
	testing.SetRealm(testing.NewUserRealm(addr("hd-root")))
	root := Take(cross(cur), 2, anyBranch(t, 2))
	b := anyBranch(t, root)
	first := Take(cross(cur), root, b)
	grand := Take(cross(cur), first, anyBranch(t, first)) // two hands down, numbered early
	for n := 0; n < MaxLine-2; n++ {
		testing.SetRealm(testing.NewUserRealm(addr("hd" + itoa(n/6))))
		Take(cross(cur), root, b)
	}
	// 99 children and 1 grandchild: exactly a hundred
	l := Line(root)
	if strings.Count(l, `"id":`) != MaxLine || !strings.HasSuffix(l, `"cutShort":false}`) || !strings.Contains(l, `"deepest":2,`) || !strings.Contains(l, `{"id":`+itoa(grand)+`,`) {
		t.Fatalf("exactly a hundred: %d listed, %s", strings.Count(l, `"id":`), l[len(l)-200:])
	}
	if !strings.Contains(Render("tree/"+itoa(root)), "100 trees have grown from this one by a cut or a gift, the farthest 2 hands away.") {
		t.Errorf("page of a hundred")
	}
	// one more child: the farthest drops off, not the newest child
	testing.SetRealm(testing.NewUserRealm(addr("hd-last")))
	last := Take(cross(cur), root, b)
	l = Line(root)
	if strings.Count(l, `"id":`) != MaxLine || !strings.HasSuffix(l, `"cutShort":true}`) || !strings.Contains(l, `"deepest":1,`) || strings.Contains(l, `{"id":`+itoa(grand)+`,`) || !strings.Contains(l, `{"id":`+itoa(last)+`,`) {
		t.Errorf("past a hundred: %d listed, %s", strings.Count(l, `"id":`), l[len(l)-200:])
	}
	// and one past a hundred children is cut off too
	testing.SetRealm(testing.NewUserRealm(addr("hd-last")))
	over := Take(cross(cur), root, b)
	if l = Line(root); strings.Count(l, `"id":`) != MaxLine || strings.Contains(l, `{"id":`+itoa(over)+`,`) || !strings.HasSuffix(l, `"cutShort":true}`) {
		t.Errorf("a hundred and one children: %s", l[len(l)-200:])
	}
	if !strings.Contains(Render("tree/"+itoa(root)), "At least 100 trees have grown from this one by a cut or a gift, the farthest at least 1 hand away.") {
		t.Errorf("page past a hundred")
	}
}

// Nothing anyone does afterwards changes where a tree came from, and nobody can
// take an accepted cutting back.
func TestNobodyChangesWhereATreeCameFrom(cur realm, t *testing.T) {
	setHeight(610000)
	testing.SetRealm(testing.NewUserRealm(addr("nc-a")))
	a := Take(cross(cur), 3, anyBranch(t, 3))
	oa := Offer(cross(cur), a, anyBranch(t, a), addr("nc-b"), 5)
	testing.SetRealm(testing.NewUserRealm(addr("nc-b")))
	b := Accept(cross(cur), oa)
	ob := Offer(cross(cur), b, anyBranch(t, b), addr("nc-c"), 6)
	testing.SetRealm(testing.NewUserRealm(addr("nc-c")))
	c := Accept(cross(cur), ob)
	wasB, wasC, hands, line := came(b), came(c), strings.Split(Hands(c), `"hands":`)[1], lineIDs(a)
	offerWas := OfferJSON(oa)

	setHeight(610040)
	testing.SetRealm(testing.NewUserRealm(addr("nc-a"))) // the ancestor
	mustPanic(t, "the giver withdraws what was accepted", "already been accepted", func() { Withdraw(cross(cur), oa) })
	mustPanic(t, "the ancestor prunes a descendant", "not yours", func() { Prune(cross(cur), b) })
	mustPanic(t, "the ancestor grafts a descendant", "not yours", func() { Graft(cross(cur), c, 5, 1, 5) })
	mustPanic(t, "the ancestor offers a descendant", "not yours", func() { Offer(cross(cur), b, anyBranch(t, b), "", 1) })
	Graft(cross(cur), a, firstStock(t, a, nil), 1, anyBranch(t, 1))
	o := Offer(cross(cur), a, anyBranch(t, a), "", 7)
	Withdraw(cross(cur), o)
	Prune(cross(cur), a)
	testing.SetRealm(testing.NewUserRealm(addr("nc-x"))) // a stranger
	mustPanic(t, "a stranger withdraws", "already been accepted", func() { Withdraw(cross(cur), ob) })
	mustPanic(t, "a stranger prunes", "not yours", func() { Prune(cross(cur), c) })
	mustPanic(t, "a stranger accepts again", "already been accepted", func() { Accept(cross(cur), ob) })
	Take(cross(cur), b, anyBranch(t, b))
	testing.SetRealm(testing.NewUserRealm(addr("nc-c"))) // the keeper
	Graft(cross(cur), c, firstStock(t, c, nil), b, anyBranch(t, b))
	Prune(cross(cur), c)

	if came(b) != wasB || came(c) != wasC {
		t.Errorf("where a tree came from changed:\n%s\n%s\n%s\n%s", wasB, came(b), wasC, came(c))
	}
	if got := strings.Split(Hands(c), `"hands":`)[1]; got != hands {
		t.Errorf("the hands changed:\n%s\n%s", hands, got)
	}
	if !strings.HasPrefix(lineIDs(a), itoa(b)+" ") || !strings.Contains(lineIDs(a), itoa(c)+" ") || len(lineIDs(a)) <= len(line) {
		t.Errorf("the line lost a tree: %q then %q", line, lineIDs(a))
	}
	if OfferJSON(oa) != offerWas {
		t.Errorf("an accepted offer changed: %s", OfferJSON(oa))
	}
}

// Every write is a plain wallet call that sends no coins.
func TestEveryWriteChecksItsCaller(cur realm, t *testing.T) {
	setHeight(620000)
	testing.SetRealm(testing.NewUserRealm(addr("cc-a")))
	a := Take(cross(cur), 1, anyBranch(t, 1))
	b := Take(cross(cur), 1, anyBranch(t, 1))
	stock := firstStock(t, a, nil)
	wood := anyBranch(t, 2)
	Graft(cross(cur), b, firstStock(t, b, nil), 2, wood)
	open := Offer(cross(cur), a, anyBranch(t, a), addr("cc-b"), 1)
	snapshot := func() string {
		return itoa(Count()) + itoa(offers.Size()) + TreeJSON(a) + TreeJSON(b) + OfferJSON(open)
	}
	was := snapshot()
	writes := []struct {
		name string
		who  string
		call func()
	}{
		{"Plant", "cc-b", func() { Plant(cross(cur), "Proxy Seed", 0, 0, 0) }},
		{"Take", "cc-b", func() { Take(cross(cur), 1, 5) }},
		{"Offer", "cc-a", func() { Offer(cross(cur), b, 5, "", 1) }},
		{"Accept", "cc-b", func() { Accept(cross(cur), open) }},
		{"Withdraw", "cc-a", func() { Withdraw(cross(cur), open) }},
		{"Graft", "cc-a", func() { Graft(cross(cur), a, stock, 2, wood) }},
		{"Prune", "cc-a", func() { Prune(cross(cur), b) }},
	}
	for _, w := range writes {
		call := w.call
		testing.SetRealm(testing.NewCodeRealm("gno.land/r/other/proxy"))
		mustPanic(t, w.name+" through a realm", "from a wallet", call)
		testing.SetRealm(testing.NewUserRealm(addr(w.who)))
		testing.SetOriginSend(chain.Coins{chain.NewCoin("ugnot", 1)})
		mustPanic(t, w.name+" with coins", "no coins", call)
		testing.SetOriginSend(nil)
	}
	if snapshot() != was {
		t.Errorf("a refused call changed something:\n%s\n%s", was, snapshot())
	}
}

// A pruned cutting stays on record with its block; it is no longer drawn, counted
// or listed, and a tree takes twelve cuttings in its life.
func TestPrunedCuttingsStayOnRecord(cur realm, t *testing.T) {
	setHeight(630000)
	testing.SetRealm(testing.NewUserRealm(addr("pr-a")))
	donor := Plant(cross(cur), "Record Donor", 1, 2, 3)
	setHeight(630040)
	testing.SetRealm(testing.NewUserRealm(addr("pr-a")))
	id := Take(cross(cur), 1, anyBranch(t, 1))
	bare := growth.Canon(growth.Grow(growthTree(get(id), 630040)))
	stock, wood := firstStock(t, id, nil), anyBranch(t, donor)
	for i := 0; i < MaxRecords; i++ {
		setHeight(630040)
		testing.SetRealm(testing.NewUserRealm(addr("pr-a")))
		Graft(cross(cur), id, stock, donor, wood)
		if i == 0 {
			if growth.Canon(growth.Grow(growthTree(get(id), 630040))) == bare {
				t.Errorf("the cutting is not drawn")
			}
			if !strings.Contains(Spread(donor), `"cuttings":1`) {
				t.Errorf("spread: %s", Spread(donor))
			}
		}
		Prune(cross(cur), id)
	}
	tr := get(id)
	if len(tr.grafts) != MaxRecords || len(tr.live()) != 0 {
		t.Fatalf("%d records, %d live", len(tr.grafts), len(tr.live()))
	}
	mustPanic(t, "a thirteenth cutting", "had its 12 cuttings", func() { Graft(cross(cur), id, stock, donor, wood) })
	mustPanic(t, "prune what is pruned", "no cutting", func() { Prune(cross(cur), id) })
	if growth.Canon(growth.Grow(growthTree(tr, 630040))) != bare {
		t.Errorf("a pruned cutting is still drawn")
	}
	if n := strings.Count(TreeJSON(id), `"prunedAt":630040}`); n != MaxRecords {
		t.Errorf("the record holds %d pruned cuttings: %s", n, TreeJSON(id))
	}
	if Spread(donor) != `{"donor":`+itoa(donor)+`,"trees":[],"cutShort":false}` {
		t.Errorf("spread after pruning: %s", Spread(donor))
	}
	if v := getVariety(donor); v.limbs != 0 || v.steps != 1+MaxRecords {
		t.Errorf("variety: %d limbs, %d steps", v.limbs, v.steps)
	}
	page := Render("tree/" + itoa(id))
	if !strings.Contains(page, "None now.") || !strings.Contains(page, "12 pruned cuttings stay on record.") {
		t.Errorf("the page after pruning: %s", page[strings.Index(page, "## Cuttings"):])
	}
	if !strings.Contains(Render("tree/"+itoa(donor)), "No tree carries a cutting grafted from this one now.") {
		t.Errorf("the donor page still lists a pruned limb")
	}
}

// A variety's figures and its journey: every tree and limb of the wood, in order.
func TestVarietyFigures(cur realm, t *testing.T) {
	setHeight(640000)
	testing.SetRealm(testing.NewUserRealm(addr("va-breeder")))
	root := Plant(cross(cur), "Quiet Quince", 2, 5, 1)
	figures := func(trees, keepers, deep, limbs, total int) string {
		return `{"variety":` + itoa(root) + `,"name":"Quiet Quince","founder":false,"breeder":"` + addr("va-breeder").String() + `","height":` + i64(testingHeight()) +
			`,"trees":` + itoa(trees) + `,"keepers":` + itoa(keepers) + `,"deepest":` + itoa(deep) + `,"limbs":` + itoa(limbs) + `,"total":` + itoa(total) + `,"journey":[`
	}
	if v := Variety(root, 0, 0); v != figures(1, 1, 0, 0, 1)+"]}" {
		t.Errorf("new: %s", v)
	}
	if !strings.Contains(Render("variety/"+itoa(root)), "Only its breeder keeps it: be its second keeper.") {
		t.Errorf("the page does not ask for a second keeper")
	}
	setHeight(640040)
	testing.SetRealm(testing.NewUserRealm(addr("va-breeder")))
	own := Take(cross(cur), root, anyBranch(t, root))
	if v := Variety(root, 0, 0); v != figures(2, 1, 1, 0, 2)+"]}" {
		t.Errorf("its breeder's own cut: %s", v)
	}
	testing.SetRealm(testing.NewUserRealm(addr("va-b")))
	other := Take(cross(cur), own, anyBranch(t, own))
	host := Take(cross(cur), 4, anyBranch(t, 4))
	Graft(cross(cur), host, firstStock(t, host, nil), other, anyBranch(t, other))
	if v := Variety(other, 0, 0); v != figures(3, 2, 2, 1, 4)+"]}" { // any tree of the wood may be asked about
		t.Errorf("a second keeper and a limb: %s", v)
	}
	setHeight(640050)
	testing.SetRealm(testing.NewUserRealm(addr("va-b")))
	Prune(cross(cur), host)
	o := Offer(cross(cur), other, anyBranch(t, other), addr("va-c"), 7)
	testing.SetRealm(testing.NewUserRealm(addr("va-c")))
	gift := Accept(cross(cur), o)
	entry := func(how string, tree int, who string, from, branch int, giver string, wish int, block, pruned int64) string {
		return `{"how":"` + how + `","tree":` + itoa(tree) + `,"owner":"` + addr(who).String() + `","from":` + itoa(from) + `,"branch":` + itoa(branch) +
			`,"giver":"` + giver + `","wish":` + itoa(wish) + `,"block":` + i64(block) + `,"prunedAt":` + i64(pruned) + `}`
	}
	g := get(host).grafts[0]
	want := figures(4, 3, 3, 0, 5) +
		entry("seedling", root, "va-breeder", 0, 0, "", 0, 640000, 0) + "," +
		entry("cut", own, "va-breeder", root, get(own).branch, "", 0, 640040, 0) + "," +
		entry("cut", other, "va-b", own, get(other).branch, "", 0, 640040, 0) + "," +
		entry("graft", host, "va-b", other, g.branch, "", 0, 640040, 640050) + "," +
		entry("gift", gift, "va-c", other, get(gift).branch, addr("va-b").String(), 7, 640050, 0) + "]}"
	if v := Variety(root, 0, 100); v != want {
		t.Errorf("journey:\n%s\n%s", v, want)
	}
	if v := Variety(root, 4, 5); v != figures(4, 3, 3, 0, 5)+entry("gift", gift, "va-c", other, get(gift).branch, addr("va-b").String(), 7, 640050, 0)+"]}" {
		t.Errorf("a later page: %s", v)
	}
	if v := Variety(root, 5, 5); v != figures(4, 3, 3, 0, 5)+"]}" {
		t.Errorf("past the end: %s", v)
	}
	page := Render("variety/" + itoa(gift))
	for _, s := range []string{"# The variety Quiet Quince", "4 trees, 3 keepers, 3 hands deep, 0 limbs on trees now.", "## Its journey", "1. Seedling: ", "2. Cut: ", "4. Graft: a limb on ", "pruned at block 640050", "5. Gift: ", "with the wish: good luck."} {
		if !strings.Contains(page, s) {
			t.Errorf("the variety page lacks %q", s)
		}
	}
	if strings.Contains(page, "be its second keeper") {
		t.Errorf("it has three keepers")
	}
	// a founder variety has no breeder
	if v := Variety(1, 0, 1); !strings.HasPrefix(v, `{"variety":1,"name":"White founder","founder":true,"breeder":"",`) || !strings.Contains(v, `"journey":[{"how":"founder","tree":1,"owner":"","from":0,`) {
		t.Errorf("founder variety: %s", v)
	}
	if !strings.Contains(Render("variety/1"), "A founder variety") || !strings.Contains(Render("variety/2/2"), "Page 2 of") { // the second variety holds over a hundred trees by now
		t.Errorf("the founder variety pages")
	}
	for _, p := range []string{"variety/1/0", "variety/1/x", "variety/999999/1", "table/0", "table/x"} {
		if !strings.Contains(Render(p), "Not found") {
			t.Errorf("path %q should not be found", p)
		}
	}
}

// Mark draws the first tree an address ever had.
func TestMark(cur realm, t *testing.T) {
	setHeight(650000)
	who := addr("mk-a")
	if Mark(who) != "" || Mark("") != "" || Mark("nonsense") != "" {
		t.Errorf("a mark for nobody")
	}
	testing.SetRealm(testing.NewUserRealm(who))
	first := Take(cross(cur), 6, anyBranch(t, 6))
	Take(cross(cur), 7, anyBranch(t, 7))
	m := Mark(who)
	if !strings.HasPrefix(m, "<svg") || m != growth.PictureSVG(growth.Grow(growthTree(get(first), 650000))) {
		t.Errorf("the mark is not the first tree: %.80s", m)
	}
	setHeight(680000)
	if Mark(who) == m {
		t.Errorf("the mark did not grow")
	}
}
