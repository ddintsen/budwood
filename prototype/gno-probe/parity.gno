// A probe, not the realm: the three operations the growth rules depend on
// (wrapping uint32 hash, truncating division, integer square root and sine),
// checked in Gno against the values the browser gives. Run: gno test .
package parity

var sin = [91]int{0, 175, 349, 523, 698, 872, 1045, 1219, 1392, 1564, 1736, 1908, 2079, 2250, 2419, 2588, 2756, 2924, 3090, 3256,
  3420, 3584, 3746, 3907, 4067, 4226, 4384, 4540, 4695, 4848, 5000, 5150, 5299, 5446, 5592, 5736, 5878, 6018, 6157, 6293,
  6428, 6561, 6691, 6820, 6947, 7071, 7193, 7314, 7431, 7547, 7660, 7771, 7880, 7986, 8090, 8192, 8290, 8387, 8480, 8572,
  8660, 8746, 8829, 8910, 8988, 9063, 9135, 9205, 9272, 9336, 9397, 9455, 9511, 9563, 9613, 9659, 9703, 9744, 9781, 9816,
  9848, 9877, 9903, 9925, 9945, 9962, 9976, 9986, 9994, 9998, 10000}

func div(a, b int) int { return a / b }

func isin(d int) int {
	d %= 360
	if d < 0 {
		d += 360
	}
	if d <= 90 {
		return sin[d]
	}
	if d <= 180 {
		return sin[180-d]
	}
	if d <= 270 {
		return -sin[d-180]
	}
	return -sin[360-d]
}

func isqrt(n int) int {
	if n < 2 {
		return n
	}
	x := n
	y := div(x+1, 2)
	for y < x {
		x = y
		y = div(x+div(n, x), 2)
	}
	return x
}

func mix(seed, node, salt uint32) uint32 {
	h := seed ^ (node * 0x9e3779b1)
	h = h ^ (salt * 0x85ebca6b)
	h = (h ^ (h >> 16)) * 0x7feb352d
	h = (h ^ (h >> 15)) * 0x846ca68b
	return h ^ (h >> 16)
}
