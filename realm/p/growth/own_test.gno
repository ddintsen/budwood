package growth

import "testing"

func TestAgeAt(t *testing.T) {
	cases := []struct{ blocks int64; age, elong int }{
		{-5, 1, 0}, {0, 1, 0}, {1, 1, 333}, {2, 1, 666}, {3, 2, 0}, {4, 2, 200}, {7, 2, 800}, {8, 3, 0},
		{23, 3, 937}, {24, 4, 0}, {99, 4, 986}, {100, 5, 0}, {699, 5, 998}, {700, 6, 0}, {3999, 6, 999},
		{4000, 7, 0}, {14000, 7, 500}, {23999, 7, 999}, {24000, 7, 1000}, {5000000, 7, 1000},
	}
	for _, c := range cases {
		age, elong := AgeAt(c.blocks)
		if age != c.age || elong != c.elong {
			t.Errorf("AgeAt(%d) = %d, %d; want %d, %d", c.blocks, age, elong, c.age, c.elong)
		}
	}
	// age never falls and elongation never exceeds 1000 as blocks pass
	last := 0
	for b := int64(0); b < 30000; b += 7 {
		age, elong := AgeAt(b)
		if age < last || elong < 0 || elong > 1000 {
			t.Errorf("AgeAt(%d) = %d, %d", b, age, elong)
		}
		last = age
	}
}

// The cheap test the realm runs must agree with the one inside Grow, which sees the whole tree.
func TestStockOKMatchesWholeTree(t *testing.T) {
	for n, seed := range []uint32{1857, 2437362345, 77, 4021} {
		habit := n % 3
		full := ownWood(seed, habit, MaxAge)
		count := 0
		for i := 0; i < len(full.all); i += 17 {
			node := full.all[i]
			if node.kind == kSprout {
				continue
			}
			for bound := 2; bound <= 6; bound++ {
				want := full.eligible(node, bound, nil)
				if got := StockOK(seed, habit, node.id, bound, nil); got != want {
					t.Errorf("seed %d habit %d branch %d bound %d: StockOK %v, whole tree %v", seed, habit, node.id, bound, got, want)
				}
				count++
			}
		}
		if count == 0 {
			t.Errorf("seed %d: nothing checked", seed)
		}
	}
}

func TestStockOKWithEarlierGraft(t *testing.T) {
	seed := uint32(1857)
	full := ownWood(seed, 1, MaxAge)
	var first *node
	for _, n := range full.all {
		if full.eligible(n, 2, nil) {
			first = n
			break
		}
	}
	if first == nil {
		t.Fatalf("no branch takes a cutting at generation 2")
	}
	taken := 0
	refused := 0
	for _, n := range full.all {
		if n.kind == kSprout {
			continue
		}
		want := full.eligible(n, 3, []int{first.index})
		if got := StockOK(seed, 1, n.id, 3, []int{first.id}); got != want {
			t.Errorf("branch %d: StockOK %v, whole tree %v", n.id, got, want)
		}
		if want {
			taken++
		} else {
			refused++
		}
	}
	if taken == 0 || refused == 0 {
		t.Errorf("expected both outcomes, got %d taken %d refused", taken, refused)
	}
	// the branch itself and its neighbours on the same line of descent refuse a second graft
	if StockOK(seed, 1, first.id, 3, []int{first.id}) {
		t.Errorf("a branch took two grafts")
	}
}

// Grow itself accepts exactly what StockOK accepts.
func TestStockOKMatchesGrow(t *testing.T) {
	tree := Tree{Seed: 1857, Habit: 1, Blossom: 0, Leaf: 1, Age: 7, Elong: 1000}
	host := Grow(Tree{Seed: tree.Seed, Habit: tree.Habit, Age: 4, Elong: 1000})
	tried := 0
	for _, s := range host.Segments {
		if s.Kind == kSprout || s.ID%5 != 1 {
			continue
		}
		tree.Grafts = []Graft{{On: 0, At: s.ID, Bound: 4, Seed: 9, Habit: 0, Blossom: 3, Leaf: 0}}
		accepted := len(Grow(tree).Unions) == 1
		if got := StockOK(tree.Seed, tree.Habit, s.ID, 4, nil); got != accepted {
			t.Errorf("branch %d: StockOK %v, Grow accepted %v", s.ID, got, accepted)
		}
		tried++
		if tried == 4 {
			break
		}
	}
	if tried == 0 {
		t.Errorf("nothing tried")
	}
}

func TestHasBranch(t *testing.T) {
	if !HasBranch(1857, 1, 1, 1) {
		t.Errorf("the trunk is missing")
	}
	if HasBranch(1857, 1, 5, 1) {
		t.Errorf("a branch of generation 1 stands in a tree of one generation")
	}
	if !HasBranch(1857, 1, 5, 2) {
		t.Errorf("the leader of generation 1 is missing from a tree of two generations")
	}
	if HasBranch(1857, 1, 4, 7) {
		t.Errorf("a shoot id counted as a branch")
	}
	if HasBranch(1857, 1, 123456, 7) || HasBranch(1857, 1, 1, 0) || HasBranch(1857, 9, 1, 3) {
		t.Errorf("a made-up branch or habit was accepted")
	}
}
