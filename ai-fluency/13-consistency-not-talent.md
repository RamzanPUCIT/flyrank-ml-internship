# Consistency, Not Talent: visual identity

Rule for this site: the design frames the work and never upstages it. Every choice below is there to make the case studies and the numbers easier to read.

## The few choices

| Choice | Value | Why |
|---|---|---|
| Accent | `#0f7a55` (one green) | Used only for links, numbers and the one action. One accent keeps attention on the proof |
| Ink / muted | `#14211c` / `#52615a` | Near-black text with a softer grey for labels, so headings and numbers stand out |
| Background / card | `#f7f9f8` / `#fff` | Quiet off-white page, white cards for the work |
| Lines | `#dfe6e2` | Thin borders instead of shadows |
| Type | System sans, 17px body, line height 1.65 | Loads instantly on every device, reads well on phones |
| Type scale | Hero 32–52px, section 26–34px, body 17px, labels 13–15px | Four sizes only, set with `clamp()` so it scales without breakpoints |
| Shape | 14px radius on every card and button | Same corner everywhere |
| Width | 1040px page, 680–780px text | Short lines are easier to read |

## Images that belong together

All images follow [02-image-curation.md](https://github.com/RamzanPUCIT/RamzanPUCIT.github.io/blob/main/docs/02-image-curation.md): real screenshots for the work, generated art only for decoration, all in the same green. The texture, favicon and share image reuse the accent and type above, so a shared link looks like the site.

## What I said no to

- A second accent colour. It would compete with the green numbers.
- The neon mesh hero texture (see the portfolio repo `docs/rejected/`).
- Web fonts. They add load time and the system font already looks clean.

Live: https://ramzanpucit.github.io/
