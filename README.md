# Selvi Enterprises: Website

One point solution for health & safety equipment and industrial needs, Bangalore.

A static, single-page website with page-transition curtains, scroll reveals, a product detail modal, a brand marquee and a WhatsApp enquiry form. No build step: plain HTML, CSS and JavaScript, hosted on GitHub Pages.

## Structure

```
index.html            page content
assets/css/style.css  brand colours, layout, transitions
assets/js/main.js     curtain transitions, reveals, modal, enquiry form
assets/img/           logo, product photos, brand and registration logos
```

## Brand colours (from the catalogue)

| Role    | Hex       |
|---------|-----------|
| Green   | `#32A934` |
| Navy    | `#253378` |
| Red     | `#E41B13` |
| Text    | `#16191F` |
| Tint    | `#EAF6EA` |

Font: Calibri (with Carlito, its metric-compatible twin, loaded for devices without Calibri).

## Editing

- Contact details live in the `#contact` section of `index.html`, and the WhatsApp number is `WA` at the top of `assets/js/main.js`.
- Each product card holds a short line (`p-short`) and the full description shown in the popup (`p-full`).
