# Steward POS — Logo kit

Logo: **House in the Box** symbol + **STEWARD [POS]** wordmark.
Meaning: the steward entrusted with the Master's house (Hebrews 3:6). The roof is the A of STEWARD; the gold door is the one accent.

## Files

Every logo comes as **SVG** (use this on the website, it stays sharp at any size) and **PNG** (transparent background, for slides, social posts and documents). Text in the SVGs is converted to shapes, so no font is needed to display them.

| Folder | What it is | Use it for |
|---|---|---|
| `horizontal/` | Symbol + name side by side | Website header/navbar, receipts, invoices, email signature |
| `stacked/` | Symbol above name | Login screen, splash screen, posters, social posts |
| `symbol/` | Symbol only | Small spaces, loading spinner, watermarks, stamps |
| `wordmark/` | Name only | Footers, wide and short spaces |
| `app-icon/` | Symbol on a square background | App stores (1024), social profile picture (800) |
| `favicon/` | Browser tab icons | `favicon.ico`, `favicon.svg`, `apple-touch-icon.png` |

Colour versions in each folder:

- `-color` — navy + gold, for light backgrounds
- `-reversed` — cream + gold, for dark/navy backgrounds
- `-black` — one colour, for printing, stamps, receipts
- `-white` — one colour, for photos or any dark background

## Colours

| Name | Hex | Use |
|---|---|---|
| Steward Navy | `#1F2B44` | Main colour: logo, headings, dark sections |
| Talent Gold | `#B8913A` | Accent only (the door, highlights). Too light for body text on cream |
| Parchment | `#F6F1E7` | Light background |

## Font

Wordmark is **Inter SemiBold**, uppercase, letter-spacing 0.14em. Use Inter for website text too (Google Fonts).

## Rules

- Keep clear space around the logo of at least the height of the gold door (about a fifth of the symbol's height).
- Don't stretch, recolour, rotate or add effects. Use the `-reversed` or `-white` file on dark backgrounds.
- Smallest sizes: horizontal logo 120 px wide; symbol 16 px (favicon).

## Website snippet

```html
<!-- in <head> -->
<link rel="icon" href="/favicon/favicon.ico" sizes="any">
<link rel="icon" href="/favicon/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/favicon/apple-touch-icon.png">

<!-- header -->
<a href="/" aria-label="Steward POS home">
  <img src="/horizontal/steward-pos-horizontal-color.svg" alt="Steward POS" height="40">
</a>
```
