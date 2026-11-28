# Mimes web app — UI kit

Click-through recreation of the core Mimes product flow, built from the design-system components. The source repo (`mimes/`) has no UI yet, so these screens are **new designs** derived from the API data model in `mimes/docs/python-ai-service-api.md`.

Screens (`index.html`, route persisted in localStorage):
- **Project** (`screens/project-setup.jsx`) — business idea form → summary / problem / solution / how it works (`/api/projects/analyze`)
- **Segments** (`screens/segments.jsx`) — ranked segment list with pain, urgency, size (`Segment`)
- **Personas** (`screens/personas.jsx → PersonaGallery`) — character cards, tick to build a panel
- **Profile** (`screens/personas.jsx → PersonaProfile`) — hero, quote, confidence, goals/frustrations/market tabs (`Persona`)
- **Interview** (`screens/interview.jsx`) — 1:1 chat with typing state (`/api/avatar/chat`)
- **Panel** (`screens/panel.jsx`) — one question, side-by-side answers from several personas

Sample data in `data.js` (fictional "Fernway" project). Replies are canned.
