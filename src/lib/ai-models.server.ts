// Central list of Gemini models. Google deprecates model IDs regularly
// (gemini-3.7-flash -> gemini-3.8-flash), and any model can return 503 under load.
// Requests try each model in order and only move on when the failure is "busy/unavailable".
export const MODEL_CHAIN = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-2.5-flash"] as const;

export const BUSY_MESSAGE = "The AI is busy right now. Please try again in a minute.";

export function isOverloadedError(err: unknown): boolean {
  const text = `${(err as any)?.statusCode ?? ""} ${(err as any)?.message ?? ""} ${(err as any)?.responseBody ?? ""} ${String(err)}`;
  return /\b(503|429)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|Service Unavailable|overloaded/i.test(text);
}

export async function runWithModelFallback<T>(
  gateway: (modelId: string) => any,
  run: (model: any) => Promise<T>,
): Promise<T> {
  let lastError: unknown;
  for (const modelId of MODEL_CHAIN) {
    try {
      return await run(gateway(modelId));
    } catch (err) {
      lastError = err;
      if (!isOverloadedError(err)) throw err;
      console.warn(`Model ${modelId} busy, trying next`);
    }
  }
  throw new Error(BUSY_MESSAGE);
}

// Wraps the model chain so streamText/generateText fall back automatically.
// The AI SDK calls doGenerate/doStream once per request; if the first model is busy
// (the error is thrown before any text streams), the next model in the chain is tried.
export function createFallbackModel(gateway: (modelId: string) => any): any {
  const first = gateway(MODEL_CHAIN[0]);
  const tryEach = async (call: (model: any) => Promise<any>) => {
    let lastError: unknown;
    for (const modelId of MODEL_CHAIN) {
      try {
        return await call(gateway(modelId));
      } catch (err) {
        lastError = err;
        if (!isOverloadedError(err)) throw err;
        console.warn(`Model ${modelId} busy, trying next`);
      }
    }
    throw lastError ?? new Error(BUSY_MESSAGE);
  };
  return {
    ...first,
    doGenerate: (options: any) => tryEach((m) => m.doGenerate(options)),
    doStream: (options: any) => tryEach((m) => m.doStream(options)),
  };
}

// Image models (Gemini image generation). Tried in order; failure just means no picture.
export const IMAGE_MODEL_CHAIN = ["gemini-nano-banana-2.1", "gemini-3.1-flash-image"] as const;

export async function generateDishImageDataUrl(apiKey: string, prompt: string): Promise<string | null> {
  for (const model of IMAGE_MODEL_CHAIN) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["IMAGE"] },
        }),
      });
      if (!res.ok) {
        console.warn(`Image model ${model} returned ${res.status}`);
        continue;
      }
      const json: any = await res.json();
      const parts: any[] = json?.candidates?.[0]?.content?.parts ?? [];
      const img = parts.find((p) => p?.inlineData?.data);
      if (img) return `data:${img.inlineData.mimeType ?? "image/png"};base64,${img.inlineData.data}`;
    } catch (err) {
      console.warn(`Image model ${model} failed`, err);
    }
  }
  return null;
}
