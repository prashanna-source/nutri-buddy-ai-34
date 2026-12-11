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
