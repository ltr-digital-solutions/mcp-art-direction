/**
 * Optional image-generation provider dispatch. The server works fully without
 * any provider (it returns crafted prompts for the client's own image tools).
 * If OPENAI_API_KEY is present, `generate_image` can call the Images API.
 */

export interface ImageProvider {
  id: string;
  available(): boolean;
  generate(prompt: string, opts: { size?: string }): Promise<{ url?: string; b64?: string; note?: string }>;
}

export const openAiProvider: ImageProvider = {
  id: "openai",
  available: () => Boolean(process.env.OPENAI_API_KEY),
  async generate(prompt, opts) {
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({ model: "gpt-image-1", prompt, size: opts.size ?? "1024x1024", n: 1 }),
    });
    if (!res.ok) throw new Error(`OpenAI images: ${res.status} ${await res.text()}`);
    const json = (await res.json()) as { data?: { url?: string; b64_json?: string }[] };
    return { url: json.data?.[0]?.url, b64: json.data?.[0]?.b64_json };
  },
};

export const PROVIDERS: ImageProvider[] = [openAiProvider];

export function getProvider(id?: string): ImageProvider | undefined {
  if (!id) return PROVIDERS.find((p) => p.available());
  return PROVIDERS.find((p) => p.id === id);
}
