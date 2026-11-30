// FridgeFlip photo scanner — Vercel serverless function.
// The browser sends one downsized JPEG; Claude lists the food it can see and maps
// each item to a FridgeFlip ingredient. The API key stays on the server
// (set ANTHROPIC_API_KEY in Vercel → Project → Settings → Environment Variables).
import Anthropic from "@anthropic-ai/sdk";

const MAX_IMAGE_B64 = 4_000_000; // ~3 MB of JPEG; the app sends ~150–400 KB
const MEDIA_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

let client = null;
const getClient = () => (client ??= new Anthropic());

const SYSTEM = `You identify food in photos for FridgeFlip, a meal-planning app for students.
The photo shows a fridge, a counter, a shopping bag, groceries or a receipt.
List each distinct food item or grocery product you can see (on a receipt, the food lines).
For each item:
- name: a short plain name a student would use ("Eggs", "Kikkoman soy sauce").
- ingredient_id: the closest id from the ingredient list, or "other" when nothing on the list really fits. Don't force a match.
- quantity: an estimate in that ingredient's unit, only when you can count it or read it on the packaging; otherwise null.
- confidence: "low" when the item is partly hidden, blurry or you are guessing.
Merge duplicates of the same item into one line. Ignore anything that isn't food or drink.
If there is no food in the photo, return an empty list.`;

function schemaFor(ids) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["items"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["name", "ingredient_id", "quantity", "confidence"],
          properties: {
            name: { type: "string" },
            ingredient_id: { type: "string", enum: [...ids, "other"] },
            quantity: { anyOf: [{ type: "number" }, { type: "null" }] },
            confidence: { type: "string", enum: ["high", "medium", "low"] },
          },
        },
      },
    },
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(501).json({ error: "not_configured" });
  }

  // Only accept calls from the app's own pages, so the endpoint isn't an open proxy.
  const origin = req.headers.origin || "";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  if (origin && origin !== `https://${host}` && origin !== `http://${host}`) {
    return res.status(403).json({ error: "forbidden" });
  }

  const { image, mediaType = "image/jpeg", ingredients } = req.body || {};
  if (typeof image !== "string" || !image || image.length > MAX_IMAGE_B64 || !/^[A-Za-z0-9+/=]+$/.test(image)) {
    return res.status(413).json({ error: "bad_image" });
  }
  if (!MEDIA_TYPES.has(mediaType)) return res.status(400).json({ error: "bad_media_type" });
  if (!Array.isArray(ingredients) || ingredients.length === 0 || ingredients.length > 300) {
    return res.status(400).json({ error: "bad_ingredients" });
  }
  const list = ingredients
    .filter((i) => i && /^[a-z0-9_]{1,40}$/.test(i.id) && typeof i.name === "string" && typeof i.unit === "string")
    .map((i) => ({ id: i.id, name: i.name.slice(0, 60), unit: i.unit.slice(0, 12) }));
  if (!list.length) return res.status(400).json({ error: "bad_ingredients" });

  try {
    const response = await getClient().beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      // If a safety classifier declines, retry on Anthropic's recommended fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "low", // a quick visual inventory, not deep reasoning
        format: { type: "json_schema", schema: schemaFor(list.map((i) => i.id)) },
      },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
            {
              type: "text",
              text: `Ingredient list (id: name, unit):\n${list.map((i) => `${i.id}: ${i.name}, ${i.unit}`).join("\n")}\n\nList the food in this photo.`,
            },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") return res.status(422).json({ error: "refused" });
    if (response.stop_reason === "max_tokens") return res.status(502).json({ error: "too_many_items" });

    const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    let data;
    try { data = JSON.parse(text); } catch { return res.status(502).json({ error: "bad_ai_output" }); }
    const items = Array.isArray(data?.items) ? data.items.slice(0, 40) : [];
    return res.status(200).json({ items });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "busy" });
    if (err instanceof Anthropic.AuthenticationError) return res.status(501).json({ error: "not_configured" });
    if (err instanceof Anthropic.APIError) {
      console.error("Claude API error", err.status, err.message);
      return res.status(502).json({ error: "ai_error" });
    }
    console.error("scan failed", err);
    return res.status(500).json({ error: "failed" });
  }
}
