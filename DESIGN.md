---
name: fintrace
description: A personal ledger you carry, check and update in seconds.
colors:
  warm-paper: '#f6f5f2'
  ink: '#1a1a1a'
  card: '#ffffff'
  primary: '#1a1a1a'
  primary-foreground: '#ffffff'
  secondary-paper: '#edeae3'
  muted-paper: '#f0ede7'
  accent-paper: '#f3f1ec'
  muted-ink: '#5e5a52'
  border: '#e6e3dc'
  input-border: '#8a857b'
  outline: 'transparent'
  ring: '#1a1a1a'
  destructive: 'oklch(0.51 0.228 27.325)'
  positive: '#1f6e36'
  negative: '#b42318'
  income-soft: '#eef7f0'
  income-border: '#bfdec9'
  expense-soft: '#fdf2e8'
  expense-border: '#f1cba8'
  transfer-soft: '#eef3fc'
  transfer-border: '#c3d4f0'
  anchor-soft: '#f4f2ee'
  anchor-border: '#dedad2'
  warning: '#d97706'
  warning-soft: '#fdf6e3'
  warning-border: '#e8b860'
  warning-foreground: '#7a4a05'
  workspace-blue: '#2f5fd0'
  workspace-blue-soft: '#e8eefb'
  workspace-rust: '#c2410c'
  workspace-rust-soft: '#fbede5'
  workspace-teal: '#0f766e'
  workspace-teal-soft: '#e3f2f0'
  workspace-violet: '#6d28d9'
  workspace-violet-soft: '#efe8fb'
  workspace-amber: '#ad4f08'
  workspace-amber-soft: '#fbf0e1'
  workspace-magenta: '#be185d'
  workspace-magenta-soft: '#fbe7f0'
  workspace-olive: '#49760e'
  workspace-olive-soft: '#eef4e1'
  workspace-sky: '#0369a1'
  workspace-sky-soft: '#e3f0f8'
typography:
  display:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '2.25rem'
    fontWeight: 800
    letterSpacing: '-0.025em'
  headline:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '2rem'
    fontWeight: 800
    letterSpacing: '-0.025em'
  section:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '1.375rem'
    fontWeight: 800
    letterSpacing: '-0.025em'
  title:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 700
  figure:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '0.9375rem'
    fontWeight: 700
    fontFeature: 'tnum'
  body:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 400
  caption:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '0.8125rem'
    fontWeight: 400
  micro:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '0.625rem'
    fontWeight: 800
  label:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 600
    letterSpacing: '0.025em'
  tile:
    fontFamily: 'Manrope Variable, system-ui, sans-serif'
    fontSize: '0.6875rem'
    fontWeight: 400
    lineHeight: 1.25
rounded:
  md: '9.6px'
  control: '10px'
  lg: '12px'
  xl: '16.8px'
  card: '21.6px'
  full: '9999px'
spacing:
  xs: '4px'
  sm: '8px'
  md: '12px'
  lg: '16px'
  xl: '20px'
  2xl: '32px'
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.primary-foreground}'
    rounded: '{rounded.lg}'
    height: '44px'
  button-workspace-action:
    backgroundColor: '{colors.workspace-blue}'
    textColor: '{colors.card}'
    rounded: '{rounded.control}'
    height: '44px'
    padding: '0 16px'
  input:
    backgroundColor: 'transparent'
    textColor: '{colors.ink}'
    rounded: '{rounded.lg}'
    height: '32px'
  pill:
    backgroundColor: '{colors.card}'
    textColor: '{colors.ink}'
    rounded: '{rounded.full}'
    height: '44px'
    padding: '0 14px'
  panel:
    backgroundColor: '{colors.card}'
    rounded: '{rounded.card}'
    padding: '20px'
  amount-field:
    backgroundColor: '{colors.card}'
    typography: '{typography.display}'
    rounded: '{rounded.card}'
    padding: '8px 16px'
---

# Design System: fintrace

## Overview

**Creative North Star: "The Pocket Balance Sheet"**

fintrace is a compact instrument for checking and updating your money in seconds, mostly one-handed on a phone. Warm paper, near-black ink and heavy Manrope headings give it the plainness of a sheet of figures; large tiles, capsules and swipes make it something you handle rather than read.

The interface is neutral until a workspace opens. Then the workspace's own colour floods the page as a soft tint and marks what is active and what is chosen, so you always know which sheet you hold. Everything else stays ink on paper, and figures stay the darkest, heaviest thing in a row.

Nothing about it should read as banking-app corporate (navy, stock trust signals, formal distance) or gamified budgeting (mascots, streaks, confetti, cheerful nudges about spending).

**Key Characteristics:**

- Thumb-first: tiles, capsules, bottom tabs and swipes lead, and desktop inherits them.
- One changing colour per workspace on an otherwise neutral, warm base.
- Tabular figures everywhere, in a heavy weight where they matter.
- Flat surfaces separated by tint, thin borders and white.
- Soft, generous shapes around strict alignment.

## Colors

A warm neutral base carries one workspace-picked accent; meaning colours appear only where they mean something.

### Primary

- **Ink** (primary): the default action outside a workspace, and all main text.
- **Workspace Accent** (one of the eight `workspace-*` values, as `--ws`): inside a workspace, the primary action, active tab, chosen tile ring and swipe-to-repeat. The colour is derived from the workspace's id, so it is stable across devices, and white text must stay readable on every accent. Accounts and categories draw from the same palette, keyed by their own ids, for their avatars and for the marks that stand for them in a chart.

### Secondary

- **Workspace Tint** (the matching `workspace-*-soft`, as `--ws-soft`): the whole page background inside a workspace, plus active navigation and full-screen forms.

### Neutral

- **Warm Paper**: page background outside a workspace.
- **Card**: every raised surface; white on tint is the main way the system separates things.
- **Secondary, Muted and Accent Paper**: quiet fills for icons, hover and secondary buttons.
- **Muted Ink**: captions, labels, inactive tabs, supporting lines.
- **Border**: pale hairlines around cards. Dashed add tiles use Muted Ink at 30%, so they hold on the tint.
- **Input Border**: 3:1 edges on bordered form controls.
- **Outline**: the edge of the white capsules on the tint, transparent today: white on tint and their own text identify them. Its own token, so an edge can be tried without touching the fields.
- **Ring**: focus indication.

### Meaning

- **Positive**: money in — income figures.
- **Negative**: money out — expense figures in the feed. A red of its own, apart from Destructive.
- **Destructive**: errors, invalid fields, destructive actions and swipe-to-delete.
- **Feed tints** (`income`, `expense`, `transfer`, `anchor`, each a soft fill and a border): the feed's cards, by what each item is. Pale enough that the figure carries the meaning.
- **Warning** family: no use in the feed today; kept for a state that needs one.

### Named Rules

**The One Sheet Rule.** Only the current workspace's colour may tint the page. A second accent competing with it is a defect; account and category colours stay inside their own avatars, and inside a chart's marks for them — a segment of a breakdown bar and the dot that ties its row to it (2026-11-20, the month card's categories), never a fill, a border or text around them. The feed's tints are not accents: they say what an item is, sit on white day panels, and stay pale.

**The Money Out Is Not An Error Rule.** Expenses are red as income is green, but in `--negative`, never `--destructive`: the two may be tuned apart, and a delete must stay distinguishable from a purchase. (Until 2026-11-10 expenses were plain ink; changed with the feed's cards.)

## Typography

**Body and Display Font:** Manrope Variable (with system-ui, sans-serif)

**Character:** One geometric family does everything. Hierarchy comes from weight, from regular up to extra-bold, with slight negative tracking on large sizes.

### Hierarchy

- **Display** (extra-bold, 36px): the amount being typed in the operation and transfer forms.
- **Headline** (extra-bold, 24px on phones, 32px from `md`): page titles.
- **Section** (extra-bold, 22px): major headings within a page.
- **Title** (bold, 16px): panel headings.
- **Figure** (bold, 15px, tabular, `text-row`): amounts in feeds and names in lists; semibold 14px on nested rows. Headline figures on tiles and cards are 24px extra-bold.
- **Body** (regular to medium, 14px): default interface text. Inputs are 16px on phones so that focusing one does not zoom the page, and 14px from `md`.
- **Caption** (13px, `text-caption`): form labels, day headings and hints.
- **Hint** (11px, Muted Ink at 85%, the floor for AA on a card): a quiet one-line pointer to a gesture or a feature, below the content it explains. Never for anything the user must read.
- **Label** (semibold, 12px, uppercase, slight tracking): card headings in forms.
- **Micro** (extra-bold, 10px): initials on badges and small icons, and nothing else. It is the floor.
- **Tile** (11px, tight leading, up to two lines): names under tiles and bottom-tab labels. On a page of tiles, with no form competing for the room, names are medium weight at 12px on phones and 14px from `md`.

### Named Rules

**The Tabular Rule.** Numerals are tabular across the whole document, set once on the root. Never turn it off for a component, because figures must align in a column.

## Layout

Mobile-first, one column by default, widening at `md` (768px). Phones get a sticky top bar with a workspace pill, a sticky page header beneath it (68px offset), and a fixed bottom bar respecting the safe area: four tabs around a round 56px add button in the workspace colour, raised above the bar, which turns into a flat × while its form is open above the bar. From `md`, a 240px sticky sidebar replaces them, and each page header carries its own Add operation button.

Content is capped at 1152px with 16px gutters on phones and 32px from `md`. Spacing follows a 4px rhythm: 8, 12 and 16px within components, 20px inside cards, 24px between larger groups. Touch targets are about 44px, and buttons from the kit are raised to that height on phones. Tile pickers use four columns.

Forms that matter are full-screen on phones, on the workspace tint with their action pinned at the bottom, and a centred dialog from `md`.

## Elevation & Depth

The system is flat. Depth comes from white cards on tinted paper and from hairline borders. A shadow means something floats above the page: dialogs, sheets, menus, popovers, the cookie notice and the floating jump button.

### Shadow Vocabulary

- **Float** (`shadow-md`, with a 10% ink ring on popovers, menus and the undo pill): menus, popovers, floating buttons, the undo pill.
- **Overlay** (`shadow-lg`): sheets and the cookie notice.
- **Card Hover** (`shadow-md` on hover): workspace cards on the workspaces page only, the one exception to the rule below.

### Named Rules

**The Shadow Means Floating Rule.** Surfaces at rest in the page have no shadow. If it scrolls with the page, separate it with tint or a border instead.

## Shapes

Generously rounded, with radius growing with size. Radii derive from a 12px base (`--radius`); 10px is the one deliberate value outside that scale, and has its own token.

- **Control** (`rounded-control`, 10px): workspace actions, icon buttons, menu items, and every avatar, whatever its size.
- **Kit** (`rounded-lg`, 12px): kit buttons and inputs.
- **Floating** (`rounded-xl`, 16.8px): menus and popovers, with 6px padding so their items nest evenly; also panels set one level inside a card.
- **Card** (`rounded-2xl`, about 22px): cards and lists. The feed is the exception, set by the rule below.
- **Entry** (`rounded-sm`, 7.2px): the feed's item cards.
- **Full**: pills, tiles and round buttons.

Full-screen phone forms lose their radius entirely.

### Named Rules

**The Concentric Rule.** A rounded box inside another takes the outer radius less the gap between them, so the gap stays even at the corners. The feed's item cards are nearly square (`rounded-sm`, 7.2px), as ledger entries, and their day panel is derived from them: `calc(var(--radius-sm) + <panel padding>)`, about 15px on phones and 19px from `md`, below a card's usual 22px.

## Components

**Tactile and direct: controls feel pressable and sized for a thumb, with the action one tap or one swipe away.**

### Buttons

- **Shape:** gently curved (12px), or 10px for workspace actions.
- **Primary:** ink fill, white text; inside a workspace, the main action uses the workspace accent, bold, 44px tall.
- **Hover / Focus:** fill drops to 80–85%; a 3px soft ring on focus; pressing nudges the button down 1px.
- **Secondary / Outline / Ghost:** quiet paper fill, a hairline on the background, or no fill until hover.
- **Destructive:** a 10% red tint with red text, reserving the solid fill for the moment of commitment.

### Pills

- **Style:** white capsule, 44px tall on phones and 36px from `md`, medium weight, on the workspace tint, with a small muted chevron or icon.
- **Use:** says what is chosen and opens something, such as the account or the date.

### Cards / Containers

- **Corner Style:** about 22px.
- **Background:** Card.
- **Shadow Strategy:** none at rest.
- **Border:** hairline, or none on full-screen forms where white on tint is enough.
- **Internal Padding:** 20px.

### Inputs / Fields

- **Style:** hairline, 12px radius, transparent fill. Search inside a card is a borderless capsule on Muted Paper, as the workspace tint would read as a hole through to the page.
- **Focus:** border shifts to Ring with a 3px soft ring.
- **Error / Disabled:** red border and soft red ring; disabled fades to 50%.

### Navigation

- **Phone:** five bottom tabs, icon above an 11px label; active turns bold in the workspace accent.
- **Desktop:** sidebar rows of at least 44px, led by a 6px dot; active fills with the tint, turns bold and colours the dot.

### Entity Tile

The signature picker: a 52px round icon in the entity's own colour, with its name below in up to two lines. A chosen tile wears a full ring in the workspace accent; a tile on the way to the chosen one, such as its parent, wears a soft ring. A category with subcategories carries their count in a neutral badge on the icon's corner.

### Feed Row

Each item is its own card, tinted by what it is: income green, expense orange, a recorded balance grey, a transfer by its side in an account's feed and blue across the workspace. Inside, an icon, name and detail, then the right-aligned figure. A difference is a dashed, faded phantom card; a run is one card with its members opening inside it. Each day is a white panel holding its cards, concentric with them (Shapes). On a phone, swiping left reveals delete and swiping right reveals repeat, both deepening in colour once letting go would act. A row reached by a jump highlights in the tint and fades over 1.8s. A swipe's delete waits 2s behind a white pill with Undo in the workspace accent, only as wide as its text, centred above the bottom tabs and above any other floating notice; it slides up in, a hairline in the accent shrinks across its foot as the window runs out, and it slides down out.

### Amount Field

A borderless white card with the figure at Display size, its sign part of the figure, green for income and ink for expense.

## Do's and Don'ts

### Do:

- **Do** take a workspace's colour from `--ws` and `--ws-soft`, set by `accentOf()`, and never hard-code one.
- **Do** define new colours as tokens in `src/index.css`, in both `:root` and `.dark`. Dark mode is planned, so new components must work in both, even though nothing switches it on yet.
- **Do** make every control usable without hover and about 44px tall on phones.
- **Do** keep transitions short: 100ms for overlays, 200ms for sheets and swipes.
- **Do** honour reduced motion for anything that loops.

### Don't:

- **Don't** drift towards banking-app corporate: navy, stock trust signals, formal distance.
- **Don't** add gamified budgeting: mascots, streaks, confetti or cheerful nudges about spending.
- **Don't** put a shadow on a surface at rest in the page.
- **Don't** colour expenses red.
- **Don't** add a second typeface, or switch off tabular numerals.
