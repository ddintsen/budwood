package parity

import "testing"

func TestMix(t *testing.T) {
	if got := mix(1857, 1, 1); got != 2851071815 {
		t.Errorf("mix(1857,1,1) = %d", got)
	}
	if got := mix(1857, 6, 3); got != 1596246011 {
		t.Errorf("mix(1857,6,3) = %d", got)
	}
	if got := mix(4021, 1, 4); got != 867443709 {
		t.Errorf("mix(4021,1,4) = %d", got)
	}
	if got := mix(1, 4294967, 24); got != 663913728 {
		t.Errorf("mix(1,4294967,24) = %d", got)
	}
	if got := mix(4294967295, 262143, 43); got != 3643540966 {
		t.Errorf("mix(4294967295,262143,43) = %d", got)
	}
	if got := mix(2166136261, 16383, 17); got != 2291888300 {
		t.Errorf("mix(2166136261,16383,17) = %d", got)
	}
	if got := mix(7, 87380, 5); got != 2697988086 {
		t.Errorf("mix(7,87380,5) = %d", got)
	}
}

func TestSin(t *testing.T) {
	if got := isin(0); got != 0 {
		t.Errorf("isin(0) = %d", got)
	}
	if got := isin(1); got != 175 {
		t.Errorf("isin(1) = %d", got)
	}
	if got := isin(45); got != 7071 {
		t.Errorf("isin(45) = %d", got)
	}
	if got := isin(90); got != 10000 {
		t.Errorf("isin(90) = %d", got)
	}
	if got := isin(91); got != 9998 {
		t.Errorf("isin(91) = %d", got)
	}
	if got := isin(135); got != 7071 {
		t.Errorf("isin(135) = %d", got)
	}
	if got := isin(180); got != 0 {
		t.Errorf("isin(180) = %d", got)
	}
	if got := isin(181); got != -175 {
		t.Errorf("isin(181) = %d", got)
	}
	if got := isin(269); got != -9998 {
		t.Errorf("isin(269) = %d", got)
	}
	if got := isin(270); got != -10000 {
		t.Errorf("isin(270) = %d", got)
	}
	if got := isin(359); got != -175 {
		t.Errorf("isin(359) = %d", got)
	}
	if got := isin(360); got != 0 {
		t.Errorf("isin(360) = %d", got)
	}
	if got := isin(-1); got != -175 {
		t.Errorf("isin(-1) = %d", got)
	}
	if got := isin(-90); got != -10000 {
		t.Errorf("isin(-90) = %d", got)
	}
	if got := isin(-135); got != -7071 {
		t.Errorf("isin(-135) = %d", got)
	}
	if got := isin(-721); got != -175 {
		t.Errorf("isin(-721) = %d", got)
	}
}

func TestSqrt(t *testing.T) {
	if got := isqrt(0); got != 0 {
		t.Errorf("isqrt(0) = %d", got)
	}
	if got := isqrt(1); got != 1 {
		t.Errorf("isqrt(1) = %d", got)
	}
	if got := isqrt(2); got != 1 {
		t.Errorf("isqrt(2) = %d", got)
	}
	if got := isqrt(3); got != 1 {
		t.Errorf("isqrt(3) = %d", got)
	}
	if got := isqrt(4); got != 2 {
		t.Errorf("isqrt(4) = %d", got)
	}
	if got := isqrt(520000); got != 721 {
		t.Errorf("isqrt(520000) = %d", got)
	}
	if got := isqrt(999999999); got != 31622 {
		t.Errorf("isqrt(999999999) = %d", got)
	}
	if got := isqrt(2241200); got != 1497 {
		t.Errorf("isqrt(2241200) = %d", got)
	}
}

func TestDiv(t *testing.T) {
	if got := div(-7, 2); got != -3 {
		t.Errorf("div(-7,2) = %d", got)
	}
	if got := div(7, -2); got != -3 {
		t.Errorf("div(7,-2) = %d", got)
	}
	if got := div(-1999999, 1000000); got != -1 {
		t.Errorf("div(-1999999,1000000) = %d", got)
	}
	if got := div(-5200, 3); got != -1733 {
		t.Errorf("div(-5200,3) = %d", got)
	}
}
