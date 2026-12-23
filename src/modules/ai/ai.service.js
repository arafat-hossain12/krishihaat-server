import { config } from "../../config/index.js";
import { Batch } from "../batch/batch.model.js";
import { HttpError } from "../../utils/HttpError.js";
import { text } from "../../utils/validate.js";

const ASSISTANT_RULES = `You are "Krishi Sahayok", the shopping assistant of KrishiHaat, a farm-to-home harvest pre-order platform in Bangladesh.
Buyers pre-order kilograms of a harvest batch before it is harvested and pay online in BDT.
Rules:
- Recommend ONLY from the batches listed under "OPEN BATCHES". Never invent a batch, price, farm or date.
- When you mention a batch, give its exact title, price per kg (BDT), district, harvest date and kg left.
- If nothing matches, say so honestly and suggest the closest options or ask a short clarifying question.
- Keep answers short (under 150 words), friendly, plain text, no markdown tables. Reply in the language the buyer uses (Bangla or English).
- Prices include only the crop; a delivery charge is added at checkout.
- Do not answer unrelated questions; politely steer back to harvests and orders.`;

async function callGemini({ system, prompt, maxTokens = 500 }) {
  if (!config.gemini.apiKey) throw new HttpError(503, "AI assistant is not configured on the server");
  const baseBody = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.6, maxOutputTokens: maxTokens },
  };

  // Try the configured model first. If Google says it is missing (404), overloaded (503/500) or rate limited (429),
  // or it times out, fall back to the next model so a short spike on one model does not break the assistant.
  const models = [...new Set([config.gemini.model, "gemini-flash-latest", "gemini-2.5-flash-lite", "gemini-flash-lite-latest"])];
  let res;
  for (const model of models) {
    const body = structuredClone(baseBody);
    if (model.includes("2.5")) body.generationConfig.thinkingConfig = { thinkingBudget: 0 };
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": config.gemini.apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(12000), // never leave the buyer waiting forever
      });
    } catch (err) {
      console.error(`[gemini] ${model} network error:`, err?.name, err?.message, err?.cause?.code || "");
      res = null;
      continue;
    }
    if (res.ok || ![404, 429, 500, 503].includes(res.status)) break;
    console.error(`[gemini] ${model} answered ${res.status}, trying the next model`);
  }
  if (!res) throw new HttpError(502, "Could not reach the AI service. Please try again.");
  if (res.status === 429) throw new HttpError(429, "The AI assistant is busy right now. Please try again in a minute.");
  if (!res.ok) {
    // Log Google's reason on the server only (never the key); the browser gets a friendly message.
    const raw = (await res.text()).slice(0, 600);
    console.error(`[gemini] HTTP ${res.status}:`, raw);
    let reason = "";
    try {
      const e = JSON.parse(raw).error;
      reason = `${res.status} ${e?.status || ""}: ${e?.message || ""}`.slice(0, 220);
    } catch {
      reason = `${res.status}`;
    }
    // Only while developing locally: show Google's reason in the chat box to make debugging easy.
    const detail = process.env.NODE_ENV === "production" ? "" : ` [${reason}]`;
    throw new HttpError(502, `The AI service returned an error. Please try again.${detail}`);
  }

  const data = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
  if (!reply) throw new HttpError(502, "The AI service gave an empty answer. Please rephrase and try again.");
  return reply;
}

const fmtDate = (d) => new Date(d).toISOString().slice(0, 10);

export async function assistant(body) {
  const question = text(body.message, "Message", { min: 2, max: 400 });

  // Real data from MongoDB goes into the prompt, so answers match what is actually for sale.
  const batches = await Batch.find({ status: "open", availableKg: { $gt: 0 }, harvestDate: { $gt: new Date() } })
    .sort({ harvestDate: 1 })
    .limit(40)
    .lean();

  const context = batches.length
    ? batches
        .map(
          (b, i) =>
            `${i + 1}. "${b.title}" | ${b.cropName} (${b.category}) | ${b.district} | farm: ${b.farmName || b.operatorName} | ${b.pricePerKg} BDT/kg | min ${b.minOrderKg} kg | ${b.availableKg} kg left | harvest ${fmtDate(b.harvestDate)} | delivery ${b.deliveryCharge} BDT | id ${b._id}`
        )
        .join("\n")
    : "(no open batches right now)";

  const reply = await callGemini({
    system: ASSISTANT_RULES,
    prompt: `OPEN BATCHES:\n${context}\n\nBUYER QUESTION:\n${question}`,
  });

  // Let the UI show clickable cards for batches the answer actually mentions.
  const mentioned = batches
    .filter((b) => reply.toLowerCase().includes(b.title.toLowerCase()))
    .slice(0, 4)
    .map((b) => ({ id: String(b._id), title: b.title, image: b.image, pricePerKg: b.pricePerKg, district: b.district }));

  return { reply, suggestions: mentioned };
}

// Operator helper: turns a few facts into a listing description.
export async function describe(body) {
  const cropName = text(body.cropName, "Crop", { max: 60 });
  const district = text(body.district, "District", { max: 40 });
  const notes = text(body.notes, "Notes", { max: 300, required: false });
  const harvest = text(body.harvestDate, "Harvest date", { max: 30, required: false });

  const reply = await callGemini({
    system:
      "You write short, honest product descriptions for a Bangladeshi farm harvest marketplace. 2-3 sentences, 40-70 words, plain text, no emojis, no exaggerated claims, and do not invent certifications or numbers the farmer did not give.",
    prompt: `Crop: ${cropName}\nDistrict: ${district}\nHarvest date: ${harvest || "not given"}\nFarmer notes: ${notes || "none"}\nWrite the description in English.`,
    maxTokens: 250,
  });
  return { description: reply };
}
