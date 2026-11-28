# Mimes Design System

**Mimes** runs customer development interviews with synthetic AI personas. It turns real user data into interactive personas so product teams can test ideas and interview target customers in seconds, without spending weeks on recruiting. Each persona is grounded in behavioral insights and research data, so its reactions, objections and decisions read like a real customer's. Teams use it for concept testing, pricing, pain-point discovery, segment reactions, ad campaign concepts, feature prioritization and user simulations.

## Sources
- Local codebase `mimes/`: a Next.js 16 + Tailwind 4 starter with no product UI yet. Its `app/layout.tsx` loads **Geist** and **Geist Mono**, which is where the mono face here comes from.
- `mimes/docs/python-ai-service-api.md`: the AI service API (`/api/projects/analyze`, `/api/personas/analyze-segments`, `/api/avatar/chat`). Every domain component maps to its data model: `Segment`, `PreviewPersona`, `Persona` and chat history.
- Brief from the user: soft and human, warm base, blue accent `#3F74D6`, a rounder friendly sans, balanced density, light mode only. Personas should feel human and get warm character cards. Confidence shows on profiles but not in chat. Copy is friendly and founder-casual.

The logo is the lowercase m drawn as two people side by side (an arch for shoulders, a dot for a head) inside a speech bubble, next to the Figtree ExtraBold "mimes" wordmark. Sources live in `assets/logo/` (`mark.svg`, the 32 px-grid `favicon.svg`, `apple-icon.svg`); the cards are `guidelines/brand-logo.html` and `guidelines/brand-favicon.html`. In the app it is `components/ds/Logo.tsx`.

## Index
- `styles.css`: the single entry point. It only holds `@import` lines (Google Fonts, the icon font, tokens).
- `tokens/`: `colors.css`, `typography.css`, `spacing.css` (also radii and control sizes), `effects.css` (shadows and motion), `base.css` (body reset, link colors, keyframes).
- `assets/icons/`: the Lucide icon font (`lucide.css` + `lucide.woff2`, v0.469.0).
- `guidelines/`: foundation specimen cards (Colors, Type, Spacing, Brand).
- `components/`: React primitives, each shipped as `.jsx` + `.d.ts` + `.prompt.md`, plus one card per folder.
  - `actions/`: Button, IconButton, Icon
  - `forms/`: Input, Textarea, Select, Checkbox, Switch, Chip
  - `display/`: Card, Badge, Tabs, Tooltip, ScoreBar
  - `feedback/`: Dialog, Toast
  - `persona/`: PersonaAvatar, ConfidenceMeter, PersonaCard, SegmentRow
  - `interview/`: ChatMessage, TypingIndicator, Composer
  - `ds-loader.js`: a preview helper that uses the compiled bundle when it exists and otherwise transpiles the `.jsx` sources in the browser.
- `ui_kits/app/`: a click-through web app covering Project, Segments, Personas, Profile, Interview and Panel.
- `SKILL.md`: an Agent Skill wrapper.

There's no existing component library, so the set above was authored from scratch around the brief and the API.
**Intentional additions:** `Icon` wraps the Lucide font. `ScoreBar` and `ConfidenceMeter` visualize the API's 0–1 scores. `SegmentRow` shows pain and urgency as 1–4 levels read from the segment's `key_characteristics`, because the API sends business fit and ease of reach as 0.

## Content fundamentals
- **Voice:** friendly and founder-casual, like a sharp research buddy rather than an enterprise tool. Write plain sentences and skip the hype.
- **Person:** address the user as "you" and call the product "we" ("We'll let you know when they're ready"). Personas speak in first person, in character, with contractions and opinions.
- **Casing:** sentence case everywhere: buttons, headings, tabs ("Start interview", "Ask the panel"). No ALL CAPS, no Title Case.
- **Personas are people.** Introduce them by first name and role: "Say hi to Maya. She runs ops at a seven-person clinic." Avoid "Persona #3" or "Synthetic User B".
- **Honesty, lightly.** Confidence words are *Strong / Good / Directional*. Low confidence gets a nudge ("Directional. Double-check with real users.") rather than a warning wall. Don't stamp "synthetic" labels inside chat.
- **Waiting copy is human:** "Reading your idea…", "Finding your segments…", "Maya is thinking…".
- **Avoid:** "leverage", "AI-powered", "revolutionize", exclamation stacks, emoji. Never use emoji in product UI.
- Examples: "Who you should talk to" · "Say hi to your customers" · "Ask everyone at once" · "Looks right? Let's find your customers."

## Visual foundations
- **Color:** warm paper neutrals (oklch hue ~70, chroma ≤0.016) with ink-brown text, never pure black or white. Mimes blue `--accent` (#3F74D6) is the only saturated UI color. Use it for primary actions, selection, focus and founder chat bubbles. Six **persona tints** (peach, butter, sage, sky, lilac, rose) share L 0.91 / C 0.05 and only change hue; they're for avatars and segment types (Consumer = peach, Business = sky, Supplier = sage). Status colors (green, amber, red) come with soft fills.
- **Type:** Figtree is used for UI and display. It's rounded-geometric and friendly but still legible. Headlines are Bold with −0.02em tracking, body is 15/22 Regular, labels are Semibold. Geist Mono (carried over from the repo) is only for numbers, scores, sizes and timestamps.
- **Spacing:** a 4px base with a 2px half-step. Pages use 40/48px padding, cards 20–28px, and gaps between cards 14–18px. Density is balanced: controls are 40px and inputs 44px.
- **Radii:** generous. Inputs 14, cards 20, dialogs 28. Buttons, chips, badges and tabs are always pills. Checkboxes use a 7px soft square, and avatars are always circles.
- **Cards:** warm white `--paper-0`, a 1px hairline `--line-1` and a soft warm `--shadow-1`. Interactive cards lift 2px on hover and move to `--shadow-2`. Selected cards get a blue border plus a 3px soft ring. The `sunken` variant (paper-2, no border) holds secondary facts, and the `accent` variant (blue-50) holds a single call to action.
- **Shadows:** low-contrast and warm-tinted (`oklch(0.3 0.03 60 / …)`). Only dialogs and toasts use `--shadow-3`. There are no inner glows.
- **Backgrounds:** a flat warm paper app background. No gradients, textures or full-bleed imagery in product UI. Persona portraits carry the imagery.
- **Imagery:** persona portraits should be warm, natural-light photos of real-looking people in their own environment, cropped to circles. Until photos exist, use initials on the persona's tint.
- **Motion:** quick and soft. `--ease-out` runs 120–200ms for hovers and fades. Messages and toasts rise 6px. Switches and pops use a light spring. Typing dots bounce on a 1.2s loop. Nothing is flashy.
- **States:** hover fills neutral surfaces with `--paper-2` and darkens blue to `--blue-600`. Press scales buttons to 0.97, and pressed fills use `--paper-3`. Focus is a blue border plus a 3px `--blue-200` ring. Disabled is 45% opacity.
- **Transparency and blur:** only the dialog scrim uses them (warm ink at 32% with an 8px blur).
- **Layout:** a fixed 248px sidebar on paper-1 with a hairline divider. Content is capped at 1120px, and chat columns at about 820px. The panel composer is sticky at the bottom.

## Iconography
- **Lucide** (v0.469.0) ships as an icon font in `assets/icons/` and is imported by `styles.css`. Use `<Icon name="message-circle" />` or `<i class="icon-message-circle">`. Lucide's rounded 2px strokes match Figtree's soft terminals.
- The repo has no icon set of its own (only Next.js boilerplate SVGs), so **Lucide is a substitution, flagged for review.**
- Sizes are 16 (dense rows), 18 (default) and 20 (nav). Icons inherit `currentColor`. They're secondary ink by default, and blue when active or used inside soft accent squares.
- Common glyphs: `message-circle` interview, `messages-square` panel, `users` personas, `layers` segments, `folder` project, `sparkles` generate, `target` goals, `frown` frustrations, `megaphone` channels, `map-pin` location.
- No emoji and no Unicode-symbol icons.

## Fonts
- Figtree and Geist Mono both load from Google Fonts. Geist matches the repo. Figtree was chosen for the "rounder, friendlier sans" brief, so swap it if you have a licensed brand face.
