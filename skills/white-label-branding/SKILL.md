---
name: white-label-branding
description: "Brand a coach's client portal in LaunchSite OS — name, logo, colours, fonts, welcome message, announcement banner, custom CSS — and control which sections clients can see. Covers the merge-not-replace rule, why the feature toggles are not cosmetic, and choosing colours that stay readable on the fiftieth viewing. Triggers: 'brand my app', 'change my portal colours', 'white label', 'my logo', 'hide labs from clients', 'announcement banner', 'rename the client app'."
---

# Branding the client portal

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

This is what the coach's clients open most days — to log a meal, read a reply, start a workout. It
is a working tool seen morning and night, not a landing page seen once. **Design for the fiftieth
viewing, not the first:** what reads as bold on day one reads as loud by week two.

## Read before you write

```
coach_get_white_label
```

Returns the current brand name, colours, fonts, feature flags, announcement and custom CSS.

```
coach_update_white_label     (destructive)
```

> **Only include fields you want to change.** It merges — everything you omit keeps its current
> value. **Never send the whole config back** just because you read it; you would be rewriting
> settings the coach tuned by hand, and the diff would look like your work.

## The feature toggles are not cosmetic

These decide **what clients can see at all**:

| Toggle | Turning it off hides |
| --- | --- |
| `show_labs` | Lab results and analyses |
| `show_compliance` | Their compliance figures |
| `show_system_status` | System status readouts |
| `show_phase_detection` | Phase progression |
| `show_gamification` | Streaks, badges, points |

**Confirm before switching any of these off.** A client who could see their lab results yesterday
and cannot today will ask what happened, and the coach should be the one who decided that.

Turning one **on** is the opposite risk: `show_labs` on for a coach who does not do lab work gives
every client an empty section that reads as a broken app. Only enable what the coach actually uses.

## Colour, in the three jobs it has

Colour separates the surfaces, makes text readable, and marks the one thing to press. Nothing else.

**Build the whole theme from ONE hue.** Take the coach's brand colour and derive everything from it.
A second competing hue is the single thing that makes a portal look amateur.

**Surfaces are near-neutral, tinted only.** `background_color`, `surface_color` and `elevated_color`
should carry a *trace* of the brand hue — a small fraction of the accent's saturation, never more. A
saturated background makes a professional tool look like a toy and fights every progress photo and
chart the client uploads.

**Depth comes from lightness, not decoration.** Three surfaces — page, card, raised — separated by
lightness alone.

**The accent is used once per screen.** `accent_color` marks the primary action. Used on headings,
borders and icons as well, it stops marking anything.

| Field | What it is |
| --- | --- |
| `accent_color` / `accent_hover` | The one thing to press |
| `background_color` / `surface_color` / `elevated_color` | Page, card, raised |
| `border_color` | Separation, quietly |
| `heading_color` / `body_color` / `muted_color` | Text, in three weights |
| `font_family` | One family |

### Contrast is not optional

Body text on its surface, headings on theirs, and the accent against whatever sits on it all have to
stay readable — including for the client reading in bed at low brightness, and the one with low
vision.

**You cannot compute a contrast ratio reliably by eye or by reasoning about hex values.** So:

- Keep body text near-black on light surfaces (or near-white on dark). Do not tint it toward the
  brand hue "for cohesion" — that is where legibility goes.
- Reserve `muted_color` for genuinely secondary text, and keep it clearly darker than the border.
- If the coach asks for something you suspect is unreadable — light grey body text, a pale accent
  with white text on it — **say so plainly and offer a near version that works**. "That's a lovely
  colour for the button, but white text on it will be hard to read; here's a slightly deeper version
  of the same hue."

## Words

- **`brand_name` / `app_name`** — what clients see this thing called.
- **`tagline`** — short. It sits under the name, not in place of a value proposition.
- **`welcome_message`** — the first thing a new client reads. Write it in the coach's voice, and
  keep it to a sentence or two; this is a greeting, not an onboarding document.
- **`logo_url`** — must be a URL that already exists. **Never invent one**, and never point it at a
  file the coach has not uploaded — a broken logo is worse than no logo.

## The announcement banner

```
announcement_enabled · announcement_text
```

It appears to **every client, on every screen**. That is its value and its whole risk.

- Use it for something genuinely time-bound: a holiday closure, a maintenance window, a launch.
- **Turn it off when it stops being true.** A banner about last month's closure is the fastest way
  to make a portal look abandoned. Nothing expires it automatically — set a reminder with
  `coach_create_calendar_events` if the coach wants one.
- Never put anything sensitive in it. Every client sees it.

## Custom CSS

`custom_css` is injected into the client portal.

Treat it as a last resort. The tokens above cover the theme; CSS that fights them breaks
unpredictably when the portal changes, and the coach will not connect the breakage to something set
months earlier.

If you do use it: keep it to a few rules, comment what each is for, and **never** use it to hide a
section — that is what the feature toggles are for, and a section hidden with CSS still loads, still
holds data, and reappears the moment a class name changes.

## A worked example

> **Coach:** Brand my client app. My logo is dark green, and call it "Ridgeline".

**1. Read what is there** — they may have set some of this already:

```
coach_get_white_label
```

**2. Ask the two things you cannot infer**, rather than guessing:

> Two quick things: do you have a logo image URL already uploaded? And do you use the labs section —
> I don't want to switch on a tab that's empty for your clients.

**3. Send only what changes:**

```json
coach_update_white_label {
  "brand_name": "Ridgeline",
  "app_name": "Ridgeline",
  "welcome_message": "Welcome in. Log your day, check your plan, message me any time.",
  "accent_color": "#2F5D46",
  "accent_hover": "#264C39",
  "background_color": "#FAFBFA",
  "surface_color": "#FFFFFF",
  "elevated_color": "#F3F6F4",
  "border_color": "#DFE6E1",
  "heading_color": "#14201A",
  "body_color": "#2B342E",
  "muted_color": "#6B7770"
}
```

One hue. Surfaces barely tinted. Text near-black. The accent appears once, on the button.

Note what is **not** in that call: no toggles, no font, no announcement, no CSS. Those keep whatever
the coach already had.

**4. Say what changed and what to check:**

> Renamed to Ridgeline and built the theme from your green — surfaces are near-white with a trace of
> it, text stays near-black so it holds up at low brightness, and the green is only on buttons.
>
> I left your feature toggles, font and announcement alone. Worth opening the client portal on your
> phone to see it as they will — and send me the logo URL when you've uploaded it.

## Related

- [onboard-a-new-client](../onboard-a-new-client/SKILL.md) — the welcome message is the first thing
  a new client reads
- [launchsite-basics](../launchsite-basics/SKILL.md) — why a write lands without a second
  confirmation
