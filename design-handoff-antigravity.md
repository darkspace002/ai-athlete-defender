# Athlete AI Defender — Design Handoff to Antigravity
### Restyle the live app to the approved "Sportly direction" · Source of truth: `design-reference.tsx`

**How to use this:** drop `design-reference.tsx` into the project root, then paste the prompt block below into Antigravity as one message. The reference file is the final approved design (roster + player detail, with mock data); Antigravity's job is to make the live app match it pixel-for-pixel while keeping all API wiring intact.

---

## PROMPT — paste everything below this line into Antigravity

```
TASK: Restyle the entire frontend to the approved design direction.

SOURCE OF TRUTH: design-reference.tsx in the project root. Read it fully
before writing any code. It is a self-contained reference implementation of
the Roster and Player Detail screens with the final visual design, built on
mock data. Replicate its design EXACTLY — tokens, spacing, typography,
component structure — but keep ALL existing data wiring: every screen must
keep reading from the real API endpoints (/predictions/latest,
/players/{id}/prediction, /players/{id}/chart, /me/check-ins, etc.).
This is a reskin of the live app, not a replacement of its logic.
Where the reference uses mock fields, map them to the real API contract
fields (overall_risk_pct, risk_band, localization, contributing_factors,
window_status.days_available, window_status.imputed_days, run_at).

── DESIGN TOKENS (create a single tokens module; use everywhere; no
   hardcoded colors anywhere else) ──
| token        | value                          | usage |
| bg           | #F6F7F4                        | page background |
| surface      | #FFFFFF                        | cards, sidebar |
| ink          | #16191C                        | primary text |
| inkSoft      | #6B7470                        | secondary text, labels |
| hairline     | #ECEEE8                        | borders, dividers, chart grid, neutral bars |
| lime         | #C6F12E                        | brand accent ONLY: active nav, active filter pills, progress fills, suggestion box, dark-card accents. NEVER for risk meaning. |
| low          | #1E7A46  (soft #E7F4EC)        | low-risk number, pill |
| mod          | #D9930D  (soft #FBF2DD)        | moderate risk + warnings/missing |
| high         | #D2422F  (soft #FBE9E6)        | high-risk number, pill, localization fills |
| darkSurface  | #1C211F                        | dark feature cards |
| radius-card  | 18px  | all cards |
| radius-pill  | 999px | pills, filter buttons, badges |
| card padding | 24px ; card gap 24px ; section gap 32px |

── TYPOGRAPHY ──
- Display (Space Grotesk, Google Fonts): ALL numbers and headings.
  Page titles 28-32/700, hero numbers 44/700, row risk numbers 22/700,
  data-window numbers 15/700. Letter-spacing -0.02em on all display text.
- Body (Inter, Google Fonts): UI text. Names 15/600, body 13-14/400-500,
  eyebrow labels 11/500-600 uppercase letter-spacing 0.08em in inkSoft.
- Load both via Google Fonts in index.html with system fallbacks.

── COMPONENT LANGUAGE (all specs visible in design-reference.tsx) ──
1. Sidebar: 72px, surface bg, hairline right border. 44px nav tiles,
   radius 12; active = lime bg + ink icon (strokeWidth 2.5); inactive =
   inkSoft. Ink logo tile "AD" on top.
2. Filter pills: 6px/16px padding, radius-pill, 1px border; active =
   lime bg + lime border + ink text; inactive = surface + hairline +
   inkSoft. Each filter group gets an 11px uppercase eyebrow label
   (TEAM, RISK) above it. transition: all .15s ease.
3. Risk pill: soft band bg + band color text, 11/500 uppercase,
   4px/10px padding, radius-pill.
4. Dark feature card (roster hero): darkSurface bg, white text,
   radius-card, 24px padding; lime line-art SVG (two rotated rect
   outlines, opacity .15) anchored bottom-left; left side = lime
   Space Grotesk 44/700 count + 15/500 white label; right side =
   max-width 420px column with "SUGGESTION" eyebrow (white 50%) and
   14/400 white-70% body, left-aligned.
5. Roster table: one surface card, radius-card; uppercase 11px header
   row; rows 16px/24px padding with hairline dividers (none on last);
   hover bg = page bg token. Row anatomy exactly as reference:
   name 15/600 + team 12 inkSoft below · risk number 22/700 band-colored
   + risk pill · top region 14/500 · sparkline · days "32/32" in
   display 15/700 + "N imputed" hairline pill when >0 · check-in dot+text
   (Today = hairline dot + inkSoft; Missing = mod dot + mod text 500).
6. Sparkline: 80x26 SVG, 14-day ACWR path in ink at 20% opacity,
   strokeWidth 1.5, last point = 3px dot in band color.
7. building_history rows: em-dash instead of risk number, "building
   history" in inkSoft; days count in mod color when <32.
8. Compact warning line (NOT a banner): under the freshness timestamp,
   mod-colored 13/500 with AlertTriangle 14px icon — "N players have not
   submitted today's wellness check-in".
9. Freshness line: CalendarClock 15px + 13px inkSoft, date in display
   700; " · 00:00 batch run" at 60% opacity. Date comes from run_at.
10. Player detail header: name 32/700 display; meta line 13 inkSoft with
    display-bold window count; right side risk 44/700 band-colored with
    20px % sign + pill "BAND RISK · NEXT 24H". Below: 6px gradient
    spectrum bar (low→mod 45%→high) with a 3x16px ink position marker
    at risk%.
11. Localization card: anterior/posterior leg SVGs from the reference
    (copy the LimbMap component as-is), region fills
    rgba(210,66,47,alpha) where alpha = .15 + pct/100*.85; ranked list
    beside it: region 13/600, pct in display 700 high color, 6px
    highSoft track with high fill bar at pct width.
12. Factors card: rows with TrendingUp(high)/TrendingDown(mod)/
    Activity(low) 16px icons, label 14/600, detail 13 inkSoft, hairline
    dividers; lime suggestion box at bottom (12px/16px padding, radius
    12, ink text 13/500).
13. Charts (recharts), exact treatments from reference:
    - Load+ACWR: hairline bars radius [4,4,0,0]; ACWR line high color
      2.5px; lime ReferenceArea 0.8–1.3 at 15% opacity; imputed days =
      4px white dots with inkSoft 1.5 stroke, reported = 2.5px high
      dots; no axis lines/ticks; grid = hairline horizontal only;
      tooltip radius 12, hairline border, no shadow.
    - ATL/CTL: mod + ink lines 2px, no dots.
    - Wellness: sleep #3D6FA8, soreness high, readiness low, 2px.
14. Apply the same tokens to the remaining screens (no reference frame
    exists, so derive from the system): login, check-in, data entry,
    demo console. Check-in stays mobile-first single column; sliders use
    lime accents for the active track/thumb; submit = lime button with
    ink text; success state keeps streak counter. Demo console: dark
    feature card for the sim date, lime primary buttons, log panel in a
    surface card with 13px Inter.

── QUALITY FLOOR ──
- Roster + check-in usable at 393px (roster may collapse to stacked
  cards below 768px; risk number remains the loudest element).
- Loading: skeleton rows in roster, skeleton cards in detail.
- Empty/edge states styled with tokens: building_history detail page
  shows "Building history — N/32 days" instead of charts where data is
  insufficient; errors in plain language with a next action.
- Visible keyboard focus: 2px lime outline, 2px offset.
- No box-shadows anywhere. No colors outside the token module.

── PROCESS ──
Work screen by screen in this order: roster → player detail → check-in
→ login → data entry → demo console. After EACH screen, stop and tell
me it's ready for browser review before continuing to the next. Run the
full pytest suite at the end to prove no API wiring broke.
```

---

## Review checklist for Afifi (per screen, in the browser)

1. Side-by-side with the Figma Make preview: tokens exact? (Pick one card and compare border, radius, padding.)
2. Real data flowing: risk numbers match `/predictions/latest`, not mock names like "Maren Solheim".
3. The four states: loading skeletons, building_history, missing check-in amber, a high-risk player's body map vs a low-risk player's (must differ).
4. 393px pass on roster + check-in.
5. Lime never appears as a risk signal anywhere.

## Notes
- The reference file is the same single-file pattern as the original prototype, so Antigravity can map components one-to-one.
- Check-in / login / demo console have no Make frames — they're specified by the token system (item 14). If any of them comes out weak, design that frame in Make and we'll issue a follow-up redline; don't block the first pass on it.
- When the restyle lands, this `design-reference.tsx` + the Make zip together are your **design deliverable evidence** for the team doc — version and date them.
