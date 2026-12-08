// PKGPATH: gno.land/r/budwood/events

// Every act emits exactly one event, and each names the tree it made or
// changed, that tree's parent and its owner.
package events

import (
	"testing"

	"gno.land/p/budwood/growth"
	"gno.land/p/nt/testutils/v0"
	"gno.land/r/budwood/orchard"
)

// stockOf is a branch that takes a cutting on the tree grown from founder 1 by
// branch 5 twice over, in its fourth generation.
func stockOf() int {
	wood := growth.CuttingSeed(growth.CuttingSeed(growth.Mix(1857, 1, 91)|1, 5), 5)
	for _, c := range []int{5, 6, 7, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31} {
		if growth.StockOK(wood, 0, c, 3, nil) {
			return c
		}
	}
	return 0
}

func main(cur realm) {
	a, b := testutils.TestAddress("ev-a"), testutils.TestAddress("ev-b")
	testing.SetHeight(100000)
	testing.SetRealm(testing.NewUserRealm(a))
	seed := orchard.Plant(cross(cur), "Event Pear", 1, 2, 3)
	testing.SetRealm(testing.NewUserRealm(a))
	taken := orchard.Take(cross(cur), 1, 5)
	testing.SetRealm(testing.NewUserRealm(a))
	first := orchard.Offer(cross(cur), taken, 5, "", 3)
	testing.SetRealm(testing.NewUserRealm(a))
	orchard.Withdraw(cross(cur), first)
	testing.SetRealm(testing.NewUserRealm(a))
	second := orchard.Offer(cross(cur), taken, 5, b, 8)
	testing.SetRealm(testing.NewUserRealm(b))
	got := orchard.Accept(cross(cur), second)
	testing.SetRealm(testing.NewUserRealm(b))
	orchard.Graft(cross(cur), got, stockOf(), 2, 5)
	testing.SetRealm(testing.NewUserRealm(b))
	orchard.Prune(cross(cur), got)
	println(seed, taken, first, second, got)
}

// Output:
// 9 10 1 2 11

// Events:
// [
//   {
//     "type": "Plant",
//     "attrs": [
//       {
//         "key": "tree",
//         "value": "9"
//       },
//       {
//         "key": "parent",
//         "value": "0"
//       },
//       {
//         "key": "owner",
//         "value": "g1v4mz6c2lta047h6lta047h6lta047h6ldlq49z"
//       }
//     ],
//     "pkg_path": "gno.land/r/budwood/orchard"
//   },
//   {
//     "type": "Take",
//     "attrs": [
//       {
//         "key": "tree",
//         "value": "10"
//       },
//       {
//         "key": "parent",
//         "value": "1"
//       },
//       {
//         "key": "owner",
//         "value": "g1v4mz6c2lta047h6lta047h6lta047h6ldlq49z"
//       },
//       {
//         "key": "branch",
//         "value": "5"
//       }
//     ],
//     "pkg_path": "gno.land/r/budwood/orchard"
//   },
//   {
//     "type": "Offer",
//     "attrs": [
//       {
//         "key": "tree",
//         "value": "10"
//       },
//       {
//         "key": "parent",
//         "value": "1"
//       },
//       {
//         "key": "owner",
//         "value": "g1v4mz6c2lta047h6lta047h6lta047h6ldlq49z"
//       },
//       {
//         "key": "offer",
//         "value": "1"
//       },
//       {
//         "key": "branch",
//         "value": "5"
//       },
//       {
//         "key": "to",
//         "value": ""
//       },
//       {
//         "key": "wish",
//         "value": "3"
//       }
//     ],
//     "pkg_path": "gno.land/r/budwood/orchard"
//   },
//   {
//     "type": "Withdraw",
//     "attrs": [
//       {
//         "key": "tree",
//         "value": "10"
//       },
//       {
//         "key": "parent",
//         "value": "1"
//       },
//       {
//         "key": "owner",
//         "value": "g1v4mz6c2lta047h6lta047h6lta047h6ldlq49z"
//       },
//       {
//         "key": "offer",
//         "value": "1"
//       }
//     ],
//     "pkg_path": "gno.land/r/budwood/orchard"
//   },
//   {
//     "type": "Offer",
//     "attrs": [
//       {
//         "key": "tree",
//         "value": "10"
//       },
//       {
//         "key": "parent",
//         "value": "1"
//       },
//       {
//         "key": "owner",
//         "value": "g1v4mz6c2lta047h6lta047h6lta047h6ldlq49z"
//       },
//       {
//         "key": "offer",
//         "value": "2"
//       },
//       {
//         "key": "branch",
//         "value": "5"
//       },
//       {
//         "key": "to",
//         "value": "g1v4mz6cjlta047h6lta047h6lta047h6lv74lfu"
//       },
//       {
//         "key": "wish",
//         "value": "8"
//       }
//     ],
//     "pkg_path": "gno.land/r/budwood/orchard"
//   },
//   {
//     "type": "Accept",
//     "attrs": [
//       {
//         "key": "tree",
//         "value": "11"
//       },
//       {
//         "key": "parent",
//         "value": "10"
//       },
//       {
//         "key": "owner",
//         "value": "g1v4mz6cjlta047h6lta047h6lta047h6lv74lfu"
//       },
//       {
//         "key": "offer",
//         "value": "2"
//       },
//       {
//         "key": "branch",
//         "value": "5"
//       },
//       {
//         "key": "giver",
//         "value": "g1v4mz6c2lta047h6lta047h6lta047h6ldlq49z"
//       },
//       {
//         "key": "wish",
//         "value": "8"
//       }
//     ],
//     "pkg_path": "gno.land/r/budwood/orchard"
//   },
//   {
//     "type": "Graft",
//     "attrs": [
//       {
//         "key": "tree",
//         "value": "11"
//       },
//       {
//         "key": "parent",
//         "value": "10"
//       },
//       {
//         "key": "owner",
//         "value": "g1v4mz6cjlta047h6lta047h6lta047h6lv74lfu"
//       },
//       {
//         "key": "donor",
//         "value": "2"
//       },
//       {
//         "key": "branch",
//         "value": "5"
//       },
//       {
//         "key": "at",
//         "value": "6"
//       }
//     ],
//     "pkg_path": "gno.land/r/budwood/orchard"
//   },
//   {
//     "type": "Prune",
//     "attrs": [
//       {
//         "key": "tree",
//         "value": "11"
//       },
//       {
//         "key": "parent",
//         "value": "10"
//       },
//       {
//         "key": "owner",
//         "value": "g1v4mz6cjlta047h6lta047h6lta047h6lv74lfu"
//       },
//       {
//         "key": "donor",
//         "value": "2"
//       },
//       {
//         "key": "at",
//         "value": "6"
//       }
//     ],
//     "pkg_path": "gno.land/r/budwood/orchard"
//   }
// ]
