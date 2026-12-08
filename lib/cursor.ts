const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];
const RETRYABLE_STATUSES = new Set([429, 503]);

function getApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set in environment variables.");
  }
  return apiKey;
}

function getModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured ? [configured] : DEFAULT_GEMINI_MODELS;
}

const BASE_RULES = `- Return ONLY valid TSX code, no markdown fences, no explanations, no comments outside the code.
- Use Tailwind CSS for all styling.
- The component must be a named export (e.g. export function Button(...)).
- The first line of the code must be the component name as a comment like: // ComponentName
- Keep it clean, modern, and production-ready.
- Do not use any tools or edit files — reply with code only.
- Do not import external packages (such as lucide-react, framer-motion, clsx, or @/components/*) — use inline SVGs for icons and standard React + Tailwind CSS only.
- Every prop must have a default value so the component renders without arguments.
- For image grids/cards, default to 3–4 demo images using https://picsum.photos/seed/{name}/600/400 URLs.
- For video components, default to demo MP4 URLs (e.g. https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4) with poster thumbnails.
- Never call .map() on a prop without a default array fallback (use images = [] or images?.map).
- For <img> and <video>, always set src to a string URL (use item.src or item.url), never pass the whole item object as src.`;

export interface RefinementContext {
  existingCode: string;
  componentName: string;
}

export function buildPrompt(
  userMessage: string,
  refinement?: RefinementContext
): string {
  if (refinement) {
    return `You are an expert React component generator.

Modify the existing component according to the user's request. Preserve the component's purpose and structure unless the user asks to change them.

Rules:
${BASE_RULES}
- Keep the component named "${refinement.componentName}" unless the user explicitly asks to rename it.
- Return the complete updated component — not a diff or partial snippet.

Existing component (${refinement.componentName}.tsx):
\`\`\`tsx
${refinement.existingCode}
\`\`\`

Modification request: ${userMessage}`;
  }

  return `You are an expert React component generator.

Rules:
${BASE_RULES}

User request: ${userMessage}`;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  promptFeedback?: {
    blockReason?: string;
  };
}

async function callGeminiModel(
  model: string,
  promptText: string,
  apiKey: string
): Promise<Response> {
  return fetch(`${GEMINI_API_BASE}/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: promptText }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
      },
    }),
  });
}

export async function generateComponentCode(
  prompt: string,
  refinement?: RefinementContext
): Promise<string> {
  const apiKey = getApiKey();
  const promptText = buildPrompt(prompt, refinement);
  const models = getModels();
  let lastError: Error | null = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await callGeminiModel(model, promptText, apiKey);

      if (res.ok) {
        const data = (await res.json()) as GeminiResponse;

        if (data.promptFeedback?.blockReason) {
          throw new Error(
            `Gemini blocked prompt: ${data.promptFeedback.blockReason}`
          );
        }

        const text = data.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? "")
          .join("")
          .trim();

        if (!text) {
          throw new Error("Gemini returned empty response");
        }

        return text;
      }

      const body = await res.text();
      lastError = new Error(`Gemini API ${res.status} (${model}): ${body}`);

      if (!RETRYABLE_STATUSES.has(res.status)) {
        throw lastError;
      }

      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  }

  throw lastError ?? new Error("Gemini API request failed");
}

export function extractComponentName(code: string): string {
  const commentMatch = code.match(/^\/\/\s*(\w+)/);
  if (commentMatch) return commentMatch[1];

  const exportMatch = code.match(/export\s+(?:default\s+)?function\s+(\w+)/);
  if (exportMatch) return exportMatch[1];

  return "Component";
}
