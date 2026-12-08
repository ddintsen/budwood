package growth

import "testing"

// Gas figures (OPEN row T8): run `gno test . -v -run TestGas` and read each "--- GAS" line.
// The gas of one test includes loading the table of vectors, so TestGasBase is the
// figure to subtract. Each test is one thing on one of the heaviest trees found by
// tools/find-worst.mjs.

func find(t *testing.T, prefix string) parityCase {
	for _, c := range parityCases {
		if len(c.name) >= len(prefix) && c.name[:len(prefix)] == prefix {
			return c
		}
	}
	t.Fatalf("no vector %q", prefix)
	return parityCase{}
}

func TestGasBase(t *testing.T) {
	c := find(t, "worst: most segments")
	if c.segments != 183 {
		t.Errorf("segments %d", c.segments)
	}
}

func TestGasGrowMostSegments(t *testing.T) {
	c := find(t, "worst: most segments")
	g := Grow(c.tree)
	if len(g.Segments) != 183 {
		t.Errorf("segments %d", len(g.Segments))
	}
}

func TestGasGrowFourGrafts(t *testing.T) {
	c := find(t, "worst: longest picture")
	g := Grow(c.tree)
	if len(g.Unions) != 4 {
		t.Errorf("unions %d", len(g.Unions))
	}
}

func TestGasPictureLongest(t *testing.T) {
	c := find(t, "worst: longest picture")
	g := Grow(c.tree)
	svg := PictureSVG(g)
	if len(svg) != c.svgLen {
		t.Errorf("picture %d", len(svg))
	}
}

func TestGasPictureMostSegments(t *testing.T) {
	c := find(t, "worst: most segments")
	g := Grow(c.tree)
	svg := PictureSVG(g)
	if len(svg) != c.svgLen {
		t.Errorf("picture %d", len(svg))
	}
}
