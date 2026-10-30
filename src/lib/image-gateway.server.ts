export type ImageConfig = {
  baseURL: string;
  apiKey: string;
  model: string;
  format: "gemini-chat";
};

export const imageSettings: Omit<ImageConfig, "apiKey"> = {
  baseURL: "https://ai.gateway.lovable.dev",
  model: "google/gemini-3-pro-image",
  format: "gemini-chat",
};

export async function editImage(config: ImageConfig, form: FormData) {
  const streaming = form.get("stream") !== "false";
  const prompt = form.get("prompt");
  const images = [...form.entries()]
    .filter(([name, value]) => (name === "image" || name === "image[]") && value instanceof File)
    .map(([, value]) => value as File);
  if (typeof prompt !== "string" || !prompt.trim() || images.length === 0) {
    return new Response("An image and edit instruction are required", { status: 400 });
  }
  const encoded = await Promise.all(images.map(async (image) => {
    const bytes = new Uint8Array(await image.arrayBuffer());
    const data = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
    return `data:${image.type};base64,${data}`;
  }));
  return fetch(`${config.baseURL}/v1/images/generations`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.model,
      messages: [{ role: "user", content: [
        { type: "text", text: prompt },
        ...encoded.map((url) => ({ type: "image_url", image_url: { url } })),
      ] }],
      modalities: ["image", "text"],
      ...(streaming ? { stream: true } : {}),
    }),
  });
}
