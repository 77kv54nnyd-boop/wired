# Wired Stats — Final Design Specification

**Status:** Approved visual direction  
**Date:** 2026-12-20  
**Scope:** Wired Stats page, light and dark themes  
**Implementation target:** `development` branch  
**Design direction:** Editorial meets analytics

## 1. Design goals

Wired Stats should feel like a considered writing product for Apple users, not a generic analytics dashboard.

The interface must:
- Make the most important statistics immediately understandable.
- Give the approved illustration a distinctive and recognisable role.
- Present charts clearly without unnecessary decoration.
- Remain elegant, quiet and readable on iPhone.
- Feel like one coherent design in light and dark themes.

The existing statistics functionality must be preserved.

## 2. Page structure and section order

The page follows this order:

1. Stats header and navigation.
2. Full illustration.
3. Overview metrics.
4. Monthly posting activity.
5. Writing trends.
6. Writing rhythm.
7. Content breakdown.
8. Top tags and mentions.
9. Additional information and explanations.

The page is primarily a single-column mobile experience. Related information can share a section, but unrelated charts should not be squeezed together.

## 3. Illustration — final and locked

The complete woman-and-landscape illustration from the approved light/dark artwork is the final design.

### Approved source files

These are the user-provided, approved PNG assets hosted in the RNK4K5 repository:

- **Dark theme:** https://github.com/77kv54nnyd-boop/RNK4K5/blob/main/wired-stats-hero-dark-no-share-button.png
- **Light theme:** https://github.com/77kv54nnyd-boop/RNK4K5/blob/main/wired-stats-hero-light-extracted.png

Use these exact files as the implementation source. Do not substitute the earlier incorrectly identified illustration or regenerate the artwork.

It includes:
- The woman's original facial features.
- Her original hairstyle and flowing hair.
- Her original pose and proportions.
- The complete surrounding landscape.
- The sun or moon and associated scenery.

### Light theme
- Blue woman.
- Orange sun.
- Original light landscape treatment.

### Dark theme
- Orange woman.
- Bluish moon.
- Original dark landscape treatment, with the screenshot share button excluded.

### Non-negotiable requirements
- Do not redraw, reinterpret or simplify the woman.
- Do not change her face, hair, pose, proportions or silhouette.
- Do not use the previous hard-cropped assets.
- Preserve the complete composition.
- Use the linked approved PNGs as the source assets.
- Maintain the original aspect ratio.
- Theme switching changes colours only, not illustration geometry.

The illustration must be treated as an independent, approved design asset. The actual approved source image must be used for asset preparation; do not substitute a newly generated interpretation.

## 4. Overview metrics

The overview uses two directly connected levels.

### Primary metrics

Three prominent metrics:
- Posts
- Words
- Days

They form the primary visual hierarchy.

### Secondary metrics

A smaller, quieter row directly underneath:
- Characters
- Streak
- Locked

These remain visible and readable. They must not be hidden behind another screen or section.

### Functional definitions
- Days means unique days with posts.
- Streak retains the existing consecutive-day calculation.
- Locked retains the existing locked-post count.
- Locked and unreadable content must not accidentally contribute to readable word or character totals.

No calculation definitions should change as part of the visual redesign.

## 5. Monthly posting activity

The primary chart is a vertical monthly bar chart.

### Structure
- Twelve evenly distributed monthly positions.
- Vertical bars with consistent widths.
- Comfortable spacing between bars.
- Clear month labels directly beneath the chart.
- A subtle horizontal reference grid.
- A clear zero baseline.
- Consistent chart dimensions in both themes.

### Initial proportions
For the iPhone 15 reference viewport:
- Approximate chart height: 145–160 CSS pixels.
- Bar width: approximately 16–19 CSS pixels.
- Month labels: approximately 11–12 CSS pixels.
- Enough horizontal spacing to distinguish all twelve months.

These are initial implementation targets and may be adjusted for actual responsive layout and legibility.

### Colour logic
- Regular months: blue.
- Current month: orange.
- The orange highlight identifies the current month, not the highest value.
- All bars retain equal visual width.

### Styling
- No gradients.
- No 3D effects.
- No individual bar shadows.
- No heavy chart borders.
- Restrained top-corner rounding.
- No unnecessary values printed above every bar.

## 6. Writing trends

The writing trend chart follows the monthly activity chart.

- Preserve the existing average characters-per-month meaning.
- Use straight SVG line segments.
- Use visible circular data points.
- Retain sharp angular joins.
- No smoothing or Bézier interpolation.
- Keep labels and grid lines understated.

The line should feel like a precise data representation, not a decorative curve.

## 7. Writing rhythm

Show the existing weekday and hourly activity information.

- Weekday activity: seven clearly labelled positions.
- Hourly activity: 24-hour distribution.
- Use consistent chart styling and restrained labels.
- Maintain readability on narrow mobile screens.
- Avoid overcrowding the two visualizations.

## 8. Content breakdown

Present the existing content categories using a compact donut chart and a clear legend.

Categories include:
- Text
- Photos
- Video
- Sound
- PDF

Use colour consistently between chart segments and legend entries.

The media breakdown is supporting information, not a fourth primary overview metric.

## 9. Top tags and mentions

Use a ranked, easy-to-scan presentation.

- Clear tag or mention labels.
- Readable counts.
- Restrained horizontal indicators where appropriate.
- Consistent alignment.
- Avoid unnecessary decorative elements.

## 10. Light theme

The light theme should feel open, clean and editorial.

- Cool, very light background.
- Dark blue-black primary text.
- Blue as the principal chart colour.
- Richer orange as the highlight.
- Green retained as a complementary status accent.
- Subtle blue-grey grid lines and separators.

Avoid pale orange that loses contrast against the background.

## 11. Dark theme

The dark theme should retain Wired's blue-black foundation.

- Deep blue-black background.
- Soft white primary text.
- Muted luminous blue chart elements.
- Warm orange highlight.
- Subtle blue grid lines.
- Green retained as a complementary status accent.

Avoid fluorescent colours and excessive contrast between unrelated interface elements.

### 11.1 Dark palette — reusable design pattern

Use this exact palette as the reference token set for Wired's dark interface surfaces, including the Stats dark theme and matching Preview pages. This is the approved alignment pattern for keeping dark pages visually consistent with the Wired start page.

| Design token | Value | Use |
|---|---|---|
| Background | `#0b0d12` | Main page background |
| Cards | `#141821` | Card and raised surface backgrounds |
| Text | `#f2f4f7` | Primary text and high-emphasis content |
| Muted text | `#9aa3b2` | Secondary labels and supporting text |
| Borders | `#272e3b` | Dividers, outlines and chart grid lines |
| Orange accent | `#f29650` | Primary warm accent, highlights and emphasis |

#### Implementation rules
- Treat these six values as shared design tokens, not page-specific approximations.
- Prefer CSS custom properties for the tokens and reference those properties throughout the page.
- Do not introduce near-duplicate hex values for the same semantic role.
- Keep chart-series colours distinct where data encoding requires it; the orange accent remains the shared warm highlight.
- Apply the palette without changing approved layout, illustration geometry, chart structure, data meaning or functionality.
- When aligning a dark Preview page, match the Wired start-page surfaces and text first; preserve the approved Stats composition.

## 12. Shared visual rules

Both themes must use:
- Identical section order.
- Identical information hierarchy.
- Identical chart geometry.
- Identical illustration composition.
- Consistent spacing and typography.
- Consistent labels and data semantics.

Only theme-dependent colours, surfaces and contrast treatments should change.

Use typography and dividers to establish hierarchy rather than placing everything inside rounded cards.

## 13. Mobile layout

Primary reference:
- iPhone 15.
- 393 × 852 CSS pixels.
- Portrait orientation.
- Device pixel ratio 3.

Requirements:
- Respect safe areas.
- Account for the Dynamic Island and available viewport height.
- Preserve readable text and chart labels.
- Avoid horizontal scrolling.
- Avoid excessively tall illustration sections.
- Do not compress the page into a desktop dashboard layout.

## 14. Functional preservation

The redesign must not change:
- Statistics calculations.
- Post-reading and decryption behaviour.
- Locked-post handling.
- IndexedDB or local-storage behaviour.
- Backup and restore.
- Existing translations.
- Navigation and back behaviour.
- Privacy and local-data handling.
- Empty states and data-availability handling.

No new framework, storage schema, remote service or unnecessary dependency should be introduced.

## 15. Implementation and acceptance criteria

- `src/` remains the source of truth for application code.
- Synchronize root published files using the existing synchronization tooling.
- Preserve and run existing statistics tests.
- Add visual-rendering regression tests where needed.
- Verify light and dark theme switching.
- Verify chart labels and layout at the iPhone reference viewport.
- Verify that all metrics retain their original values and definitions.
- Run both required CI checks: `check` and `safari-indexeddb`.
- Deploy to Wired Preview for real-device review before any production release.

## 16. Release boundary

All implementation work is performed on `development`.

The `main` branch and production deployment must remain unchanged unless a separate, explicit release instruction is given.

**Final design principle:** The woman illustration is locked. The visual system is approved as the implementation baseline. The surrounding interface can be refined during implementation only when necessary for responsive behaviour, accessibility or consistency, without changing the approved direction.
