---
version: alpha
name: Budwood
description: One living orchard behind every page and one camera through it. White words on open sky, one white pill, glass without rims. Every page ends at nightfall.
colors:
  primary: "#FFFFFF"
  on-primary: "#0D2B54"
  ink: "#0D2B54"
  azure: "#0F5DFA"
  blossom: "#FFC4D4"
  lamp: "#FFB562"
  depth: "#061C44"
typography:
  display:
    fontFamily: Instrument Serif
    fontWeight: 400
  body:
    fontFamily: Hanken Grotesk Variable
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.55
  action:
    fontFamily: Hanken Grotesk Variable
    fontSize: 15px
    fontWeight: 600
rounded:
  pill: 999px
  field: 14px
  sheet: 28px
spacing:
  s1: 4px
  s2: 8px
  s3: 12px
  s4: 16px
  s5: 24px
  s6: 32px
  s7: 48px
  s8: 64px
  s9: 96px
---

## Overview

Budwood is an orchard on Gno.land, and the site is that orchard. One three.js scene is mounted once and stays behind every page; the pages are transparent words laid on it. Scrolling moves the camera inside a page, a link flies it up through cloud and down onto the next page, and the end of every page is nightfall over the place the page stood in. Nothing in the picture is a photograph or a flat cut-out: the trees are computed by the same integer rules the contract uses, the gnomes are figures built in code, and the light of each page is one of a few named hours (morning, noon, evening, dusk, night).

The home page is a flight in five chapters, numbered 01 to 05 because they are a real sequence: grafting, growing with the blocks, the orchard as one contract, passing a cutting on, and the eight wishes. It tells one short tale and every sentence of it is a fact of the contract. On the chain build the second chapter shows the chain's block of this moment.

The direction follows the one-world, one-camera sites of studios such as Lusion; EverSwap was the main reference.

## Colors

Words on the world are white; quiet words are white at 78 %; a hairline is white at 32 %. `ink` is the text of the white pill and the tone of sheets. `azure` fills a white pill under the pointer, spreading from where the pointer came in. `blossom` warms a word link under the pointer and nothing else. `lamp` is light inside the scene and the thread of a journey. Behind words the world is deepened by one gradient of `depth`, without an edge; on a working page it stands behind the words only, so the tree stays in its own light.

## Typography

Instrument Serif (regular and italic only, so nothing is bolded) for every word that is looked at: the name, chapter words, titles, statements. Hanken Grotesk for every word that is read or pressed, with tabular figures for block heights. Both under the SIL Open Font License. Sizes are fluid: the name on the first screen `clamp(56px, min(17.2vw, 31vh), 330px)`, a chapter word `clamp(64px, 8.4vw, 148px)`, a page title `clamp(48px, 5.6vw, 96px)`, a statement `clamp(26px, 2.4vw, 40px)`. Sentence case everywhere.

## Layout

Two layouts on the one world. A chapter page (home, how it works, about, journeys, proof, questions) keeps its words on the centre axis and its facts in hairline rows below. A bench page (orchard, tree, variety, cutting, plant, graft, garden) keeps its words in the left columns and the living tree on the right, with its name at its foot. The page edge is `clamp(20px, 2.8vw, 40px)` and the header, the content and the footer share it. Spacing comes from the `s1` to `s9` scale only.

The phone layout is for a narrow window standing upright (under 700 px wide, portrait): the tree above in its light, the words below, one column of rows, targets of at least 44 px. A window lying on its side, however low, keeps the wide layout and steps its type and gaps down in tiers at 620, 520, 440 and 300 px of height.

## Elevation & Depth

Depth is the scene's own: tags hang in front of wood, wood in front of sky, cloud in front of the lens. A surface (the header pill, the second-rank button, a field, the menu sheet, the wallet sheet) is a fill and a blur, never an outline. There are no cards, frames or panels behind text and no decorative shadows.

## Shapes

Controls are pills: 52 px high, 48 on a phone, radius 999 px. Fields are rounded at 14 px and sheets at 28 px, on all four corners. A tag on a graft has one hole and a string. The five diamonds of the rail are the five chapters.

## Components

- Header: the wordmark, one line of what the place is, and one glass pill that holds "Menu" and the wallet action.
- Actions: one white pill per view; a second action is glass; a link that leaves the page is underlined text with one thin SVG arrow.
- Rows: a label and a fact on a hairline, straight on the world.
- Tags and rings: words hung on the tree itself, placed from points in the 3D scene.
- Sheets: the menu and the wallet sheet, glass over the live world, one title, one line and one action at a time.
- Footer: night falls, the lit orchard comes up, and it names the next chapter with one pill and three figures read from the chain.

## Motion

One orchestrated moment per page: the flight in. Words rise from under a mask; hover takes about half a second on `cubic-bezier(0.16, 1, 0.3, 1)`. With reduced motion asked for, flights and fills do not play. Without WebGL the same pages stand on a still rendered by the same scene.

## Art

The painted surfaces of the world (cloud bands, hills, bark, a petal, the meadow floor) in `app/src/assets/r7` and the night picture in `app/src/assets/nursery` were made for this project with image generation tools. Trees, grass, gnomes, lantern and light are built by the code in `app/src/scene3d`.

## Do's and Don'ts

- Do compute every tree from integer traits by the shared rules.
- Do say plainly what is a preview and what is read from the chain.
- Do keep icons as SVG, never font glyphs.
- Don't put a frame, a card or an outline around anything.
- Don't use uppercase, eyebrows, badges or decorative dots, numbers and lines.
- Don't cut between pages: fly.
