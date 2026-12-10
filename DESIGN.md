---
version: alpha
name: Budwood
description: An orchard at the blue hour, one warm lantern. Black wood, flat keylined blossom, raffia bindings and paper tags. Without 3D, the same trees as a grower's plate under a spring sky.
colors:
  primary: "#1E1512"
  on-primary: "#FFFFFF"
  cream: "#F4E7C4"
  mist: "#C4DADF"
  ground: "#0C1F28"
  night: "#0F2429"
  zenith: "#08304A"
  lamp: "#FFB562"
  lamp-on-light: "#A8440C"
  paper-brown: "#4A3A31"
  sky: "#A9D0EE"
  sky-top: "#74AEE0"
  horizon: "#DCEEF8"
  paper: "#FFFFFF"
  leaf-paper: "#F2E7CB"
  label: "#FBF3DD"
  sepia: "#1E1512"
  sepia-soft: "#5A4536"
  rose-ink: "#A52348"
  end-sky: "#0C1A31"
  raffia: "#E9D59C"
  cut-wood: "#F4E7C4"
  muted: "#2E3B46"
  failure: "#9C1030"
  blossom-white: "#FFFFFF"
  blossom-blush: "#FFC4D4"
  blossom-rose: "#EE5C8E"
  blossom-crimson: "#B80F3A"
  blossom-apricot: "#FF9533"
  blossom-butter: "#FFD426"
  blossom-violet: "#6E3FB8"
  blossom-coral: "#F2503B"
  leaf-green: "#3F6E24"
  leaf-lime: "#6C9A2E"
  leaf-deep: "#2F5A46"
  leaf-copper: "#8E3B2F"
typography:
  hero:
    fontFamily: Bricolage Grotesque Variable
    fontSize: 68px
    fontWeight: 700
    lineHeight: 66px
    letterSpacing: -0.025em
  hero-phone:
    fontFamily: Bricolage Grotesque Variable
    fontSize: 38px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.01em
  title:
    fontFamily: Bricolage Grotesque Variable
    fontSize: 60px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -0.025em
  title-phone:
    fontFamily: Bricolage Grotesque Variable
    fontSize: 36px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.01em
  section:
    fontFamily: Bricolage Grotesque Variable
    fontSize: 34px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.01em
  section-phone:
    fontFamily: Bricolage Grotesque Variable
    fontSize: 26px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.01em
  name:
    fontFamily: Bricolage Grotesque Variable
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  lead:
    fontFamily: Hanken Grotesk Variable
    fontSize: 20px
    fontWeight: 400
    lineHeight: 30px
  lead-phone:
    fontFamily: Hanken Grotesk Variable
    fontSize: 17px
    fontWeight: 400
    lineHeight: 26px
  body:
    fontFamily: Hanken Grotesk Variable
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28px
  body-phone:
    fontFamily: Hanken Grotesk Variable
    fontSize: 16px
    fontWeight: 400
    lineHeight: 25px
  action:
    fontFamily: Hanken Grotesk Variable
    fontSize: 16px
    fontWeight: 600
    lineHeight: 20px
  small:
    fontFamily: Hanken Grotesk Variable
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
rounded:
  sm: 14px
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
  edge: 64px
  edge-phone: 20px
  gap-title: 24px
  gap-title-phone: 16px
  gap-paragraph: 16px
  gap-actions: 48px
  gap-actions-phone: 32px
  gap-section: 96px
  gap-section-phone: 64px
components:
  page:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.cream}"
    typography: "{typography.body}"
  supporting-text:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.mist}"
    typography: "{typography.small}"
  headline:
    backgroundColor: "{colors.zenith}"
    textColor: "{colors.cream}"
    typography: "{typography.title}"
  headline-phone:
    backgroundColor: "{colors.zenith}"
    textColor: "{colors.cream}"
    typography: "{typography.title-phone}"
  home-headline:
    backgroundColor: "{colors.zenith}"
    textColor: "{colors.cream}"
    typography: "{typography.hero}"
  menu-sheet:
    backgroundColor: "{colors.night}"
    textColor: "{colors.cream}"
    typography: "{typography.section}"
  wordmark:
    backgroundColor: "{colors.zenith}"
    textColor: "{colors.cream}"
    height: 32px
  wordmark-cutting:
    backgroundColor: "{colors.night}"
    textColor: "{colors.lamp}"
  button-primary:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.primary}"
    typography: "{typography.action}"
    rounded: "{rounded.sm}"
    height: 48px
    padding: 24px
  button-secondary:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.cream}"
    typography: "{typography.action}"
    rounded: "{rounded.sm}"
    height: 48px
    padding: 24px
  paper-sheet:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: 24px
  paper-sheet-note:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.paper-brown}"
    typography: "{typography.small}"
  tag:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.primary}"
    typography: "{typography.small}"
    rounded: "{rounded.sm}"
    padding: 16px
  flat-page:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
  flat-top:
    backgroundColor: "{colors.sky-top}"
    textColor: "{colors.primary}"
    typography: "{typography.name}"
  flat-horizon-note:
    backgroundColor: "{colors.horizon}"
    textColor: "{colors.muted}"
    typography: "{typography.small}"
  flat-wordmark-cutting:
    backgroundColor: "{colors.horizon}"
    textColor: "{colors.lamp-on-light}"
  flat-button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.action}"
    rounded: "{rounded.sm}"
    height: 48px
    padding: 24px
  sheet-failure:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.failure}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: 24px
  binding:
    backgroundColor: "{colors.raffia}"
    textColor: "{colors.primary}"
  cut-face:
    backgroundColor: "{colors.cut-wood}"
    textColor: "{colors.primary}"
  variety-white:
    backgroundColor: "{colors.blossom-white}"
    textColor: "{colors.primary}"
  variety-blush:
    backgroundColor: "{colors.blossom-blush}"
    textColor: "{colors.primary}"
  variety-rose:
    backgroundColor: "{colors.blossom-rose}"
    textColor: "{colors.primary}"
  variety-crimson:
    backgroundColor: "{colors.blossom-crimson}"
    textColor: "{colors.on-primary}"
  variety-apricot:
    backgroundColor: "{colors.blossom-apricot}"
    textColor: "{colors.primary}"
  variety-butter:
    backgroundColor: "{colors.blossom-butter}"
    textColor: "{colors.primary}"
  variety-violet:
    backgroundColor: "{colors.blossom-violet}"
    textColor: "{colors.on-primary}"
  variety-coral:
    backgroundColor: "{colors.blossom-coral}"
    textColor: "{colors.primary}"
  leaf-0:
    backgroundColor: "{colors.leaf-green}"
    textColor: "{colors.on-primary}"
  leaf-1:
    backgroundColor: "{colors.leaf-lime}"
    textColor: "{colors.primary}"
  leaf-2:
    backgroundColor: "{colors.leaf-deep}"
    textColor: "{colors.on-primary}"
  leaf-3:
    backgroundColor: "{colors.leaf-copper}"
    textColor: "{colors.on-primary}"
---

## Overview

Budwood is an orchard on Gno.land. The world is the page and the tree is the interface. Every page opens on the blue-hour world (the live 3D scene with a computed tree, or a still rendered by that same scene). Below it the page turns into a nursery's paper, with ink, grafting engravings and hanging labels, and ends in the orchard at night with one paper label that holds every link. Without WebGL the same pages stand on a flat spring sky with drawn trees. Dials: variance 7, motion 5, density 3 (work screens 4). Reasons and references: `docs/design/DIRECTION.md`, page spec `docs/design/PAGES.md`.

## Colors

In the blue hour, words are `cream`, supporting text is `mist`, the ground runs from `zenith` through `night` to `ground`, and paper (tags, the table card, sheets) is `cream` with ink. `lamp` is warm light and the thread of a journey, nothing else; on light ground the cutting of the wordmark takes `lamp-on-light`. In the flat theme the interface is ink (`primary`) and `paper` on `sky`, graded from `sky-top` to `horizon`. A saturated colour always means a variety: blossom and leaf colours are never used for buttons, links or status. `raffia` and `cut-wood` belong to the graft union. `failure` appears only as text on paper. Every blossom has an ink keyline.

## Typography

Instrument Serif (SIL OFL 1.1, regular and italic only, so nothing is ever bolded) for the big words, headlines and section titles, set light and tight; Hanken Grotesk (SIL OFL 1.1) for reading and controls, with tabular figures for block heights; Geist Mono (SIL OFL 1.1) for the chain's numbers. Bricolage Grotesque remains only in the wordmark outlines. Licences: `docs/design/assets/fonts.md`. Sentence case everywhere. Tracking -0.025em from 48 px up, -0.01em below. Under 700 px wide the `-phone` sizes apply. The first screen of home scales `hero` with the window. Reading measure 60 to 68 characters.

## Layout

One spacing scale, `s1` to `s9`, held as CSS custom properties `--s1` to `--s9`. Title to text `gap-title`; paragraph to paragraph `gap-paragraph`; text to actions `gap-actions`, never under 24 px inside a card or sheet; between two actions 16 px stacked, 32 px beside a text link; section to section `gap-section`. Page edge `edge`, `edge-phone` on a phone (48 and 32 px at the widths between).

Below the first screen: `leaf-paper` with a fine grain, text in `sepia` and `sepia-soft`, numerals in `rose-ink`, rules of 1.5 px. The home page reads as one sentence with pictures among its words, four engraved plates numbered I to IV, the eight wishes hung on one engraved tree, and the founders in a row to walk along. Lists are ruled, full width, with large names: the orchard shows each tree's picture beside its name, a journey list draws one length of twine per variety with a knot for every tree and limb that carries it.

The end of a reading page is a painting of the keeper tying a label at night (`end-sky` above it), a headline on its sky, one `label` card hanging on twine with every link, and three figures read from the chain once it comes into view. Working screens end with the same label laid flat.

The first screen is the full-bleed world, one window tall, with the words on open sky: left column on wide screens, top of the screen on a phone or an upright tablet. It scrolls away with the page and joins the ground below without an edge. Actions of a work screen sit within thumb reach at the bottom on a phone; the foot of that screen holds the preview line and "Start over".

Header: wordmark left; from 1100 px up the seven page links and the wallet button, the current page underlined; narrower, "Menu" (SVG and the word) and the wallet button. The menu is a full-screen deep blue dialog with the same links in large display type. Every page ends with the same label.

## Elevation & Depth

Depth comes from the picture: tags hang in front of wood, wood in front of sky. No borders around controls: the second action over the scene is smoked glass. Paper hung in the scene or on the page (tags, labels, the table card, the cord) and the wallet sheet cast a soft shadow, and words laid over the picture carry a faint dark glow for contrast.

## Shapes

Controls, tags, cards and sheets: `rounded.sm` on all four corners, or square. A tag has one punched hole and a string. Blossom is five round petals seen face on, or three seen from the side; a bud is a teardrop in an ink calyx, always on the bark; leaves are pointed ovals; wood is tapered, never an even stroke; a cutting is thinner than the stock it is bound to.

## Components

Logo: one wordmark, "budwood" in lowercase in the display face (opsz 96, weight 700), its first b grafted with a cutting and a bud. `<Wordmark />` in `app/src/brand.jsx`: letters take the text colour, the cutting takes `lamp` (or `lamp-on-light`). 32 px high in the header, 28 px on a phone; the home link is named "Budwood". Favicon and touch icon: `app/public/`. In running text the name is "Budwood".

Actions: one solid action per view (cream with ink in the blue hour, ink with white in the flat theme), the second a quiet fill without a border, or an underlined text link. No icon beside a button. Targets are at least 44 px.

Tag: appears on a graft union and names its source; tied by a string through a ringed hole on the end nearest the union. A sample tree is labelled as a sample. The wallet sheet holds one title, one line and one action.

Pages: a section is a display title, an optional status line in plain small text ("Works in this preview" or "Arrives with the next contract") and body text. A list is rows or columns of plain text, divided by space. A tree picture is a still rendered by the app's own scene from a real seed and branches (`app/scripts/plates.mjs` makes them again) with a caption that says which tree it is. A journey is a path of stops joined by one `lamp` thread.

## Art

The engravings and the night painting in `app/src/assets/nursery/` were made for this project with AI image tools (Antigravity for the engraved sheets and the old tree, Codex for the painting, with the project's own keeper sheet for the character) and prepared by `app/scripts/engravings.py`. The engraved manner follows nineteenth-century grafting plates; no plate was copied.

## Do's and Don'ts

- Do compute every tree from integer traits by the shared rules.
- Do label sample trees as samples until they are read from the chain.
- Do say plainly which features are not built yet.
- Do let the tree cross the frame; keep the text off the densest part of the crown.
- Do keep icons as SVG, never font glyphs.
- Don't box the scene, pin a section or move anything the chain has not changed.
- Don't use uppercase, eyebrows, counters, badges, pills or decorative dots and lines.
- Don't use a blossom colour for interface chrome.
