# Component Builder

A Next.js app that turns natural-language prompts into React components using the **Google Gemini API**. Describe a UI in chat, get production-ready TSX on the right, preview it live, and browse past generations — all in one place.

## Features

- **Chat-driven generation** — type a prompt (e.g. “A card with image, title and description”) and receive TSX code.
- **Code panel** — syntax-highlighted output with line numbers and one-click copy.
- **Live preview** — renders generated components in a sandboxed iframe without leaving the app.
- **Saved history** — components are stored in `localStorage` so you can revisit, compare, and delete past results. 
- **Shadcn UI shell** — the app itself uses [shadcn/ui](https://ui.shadcn.com) (dark theme, violet accent) for buttons, inputs, tabs, cards, and more.

## Tech stack

| Layer | Tools |
|-------|-------|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, shadcn/ui (`base-nova` style) |
| AI | Google Gemini API (`gemini-2.5-flash` / `gemini-2.5-flash-lite`) |
| Code display | `react-syntax-highlighter` |
| Icons | `lucide-react` |

## Project structure

```
app/
  page.tsx              # Main layout + saved-component state
  layout.tsx            # Root layout (fonts, dark mode)
  globals.css           # Tailwind + shadcn theme tokens
  api/generate/route.ts # Server route — calls Gemini API

components/
  ChatSidebar.tsx       # Chat UI + prompt suggestions
  CodePanel.tsx         # Code / Preview tabs, copy, history link
  ComponentPreview.tsx  # iframe-based live preview
  SavedComponentsGallery.tsx
  ComponentCard.tsx
  MessageBubble.tsx
  ui/                   # shadcn primitives (button, input, tabs, …)

lib/
  cursor.ts             # Gemini API client + prompt builder
  preview.ts            # Transforms TSX for iframe preview
  demoMedia.ts          # Fallback demo images/videos for preview
  types.ts              # Shared TypeScript types
```

## Prerequisites

- **Node.js 18+**
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey) (see [ai.google.dev/gemini-api/docs](https://ai.google.dev/gemini-api/docs))

## Getting started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Create `.env.local` in the project root:

   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

   The key is used only on the server (`app/api/generate/route.ts`) and is never exposed to the browser.

3. **Run the dev server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## How to use

1. Enter a component description in the left sidebar, or click a suggestion chip.
2. Wait for the AI response — generated code appears in the right panel.
3. Switch between **Code** and **Preview** tabs to inspect or render the component.
4. Click **Copy** to copy the TSX to your clipboard.
5. Use **Past Components** to browse everything saved in this browser session (persisted via `localStorage`).

## How generation works

1. The browser sends your prompt to `POST /api/generate`.
2. The server builds a structured prompt (Tailwind-only TSX, named export, inline SVGs, safe defaults for props/media) and sends it to the Gemini API (`gemini-2.5-flash` with automatic retry and fallback to `gemini-2.5-flash-lite`).
3. The route strips markdown fences and extracts the component name.
4. The response `{ code, componentName }` is displayed in the UI and saved locally.

Generated components use **Tailwind CSS** (not shadcn) so they stay self-contained and easy to paste into any project.

## Adding shadcn components

The app shell is built with shadcn/ui. To add more primitives:

```bash
npx shadcn@latest add dialog dropdown-menu tooltip
```

Configuration lives in `components.json`. Theme variables are in `app/globals.css`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Run production server |
| `npm run lint` | Run ESLint |

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `GEMINI_API_KEY is missing` | Add the key to `.env.local` and restart the dev server |
| `Invalid GEMINI_API_KEY` | Create a new key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
| Rate-limited or overloaded (429/503) | Wait a few seconds and retry (free tier has per-minute limits) |
| Preview blank / error | Ensure the generated code uses valid TSX and string URLs for media |

## License

Private project — see repository root for license details.
