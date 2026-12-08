package growth

import "testing"

// The shared vectors: every tree here is grown and drawn in JavaScript
// (prototype/first-frame, tools/make-gno-vectors.mjs) and the Gno package must
// give the same canonical text hash and the same picture hash. The first six
// are the ones in prototype/first-frame/vectors.json.

func TestParity(t *testing.T) {
	for _, c := range parityCases {
		g := Grow(c.tree)
		if len(g.Segments) != c.segments || len(g.Flowers) != c.flowers || len(g.Leaves) != c.leaves || len(g.Unions) != c.unions {
			t.Errorf("%s: counts %d %d %d %d, want %d %d %d %d", c.name, len(g.Segments), len(g.Flowers), len(g.Leaves), len(g.Unions), c.segments, c.flowers, c.leaves, c.unions)
			continue
		}
		if got := Digest(Canon(g)); got != c.canon {
			t.Errorf("%s: canon hash %s, want %s", c.name, got, c.canon)
		}
	}
}

func TestParityPicture(t *testing.T) {
	for _, c := range parityCases {
		svg := PictureSVG(Grow(c.tree))
		if len(svg) != c.svgLen {
			t.Errorf("%s: picture is %d bytes, want %d", c.name, len(svg), c.svgLen)
			continue
		}
		if got := Digest(svg); got != c.svg {
			t.Errorf("%s: picture hash %s, want %s", c.name, got, c.svg)
		}
	}
}
