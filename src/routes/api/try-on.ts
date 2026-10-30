import { createFileRoute } from "@tanstack/react-router";
import { editImage, imageSettings } from "@/lib/image-gateway.server";

const PROMPT =
  "The first image is a customer's car. The second image is a wheel rim product. Replace every visible wheel rim on the car with this exact rim design, matching its spoke pattern, finish and color. Keep the car body, paint, tires, angle, lighting, background and everything else exactly the same. Correct perspective and scale for each wheel. Photorealistic.";

function isAllowedWheelUrl(url: string) {
  if (url.startsWith("https://cdn.shopify.com/")) return true;
  try {
    const u = new URL(url);
    const hosts = [process.env["SUPABASE_URL"], process.env["VITE_SUPABASE_URL"]]
      .filter(Boolean)
      .map((h) => new URL(h as string).host);
    const hostOk = hosts.includes(u.host) || u.host.endsWith(".supabase.co") || u.host.endsWith(".lovable.cloud");
    return u.protocol === "https:" && hostOk && u.pathname.startsWith("/storage/v1/object/sign/wheel-images/");
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/api/try-on")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return new Response("Missing LOVABLE_API_KEY", { status: 500 });
        const incoming = await request.formData();
        const car = incoming.get("car");
        const wheelUrl = incoming.get("wheelUrl");
        if (!(car instanceof File) || typeof wheelUrl !== "string" || !isAllowedWheelUrl(wheelUrl)) {
          return new Response("A car photo and a wheel are required", { status: 400 });
        }
        const wheelRes = await fetch(wheelUrl);
        if (!wheelRes.ok) return new Response("Could not load wheel image", { status: 400 });
        const wheelBlob = await wheelRes.blob();

        const form = new FormData();
        form.append("prompt", PROMPT);
        form.append("image[]", car, car.name || "car.png");
        form.append("image[]", new File([wheelBlob], "wheel.png", { type: wheelBlob.type || "image/png" }));
        const stream = incoming.get("stream");
        if (typeof stream === "string") form.set("stream", stream);

        const upstream = await editImage({ ...imageSettings, apiKey }, form);
        const headers = new Headers({
          "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
          "Cache-Control": "no-cache",
        });
        upstream.headers.forEach((value, key) => {
          if (key.toLowerCase().startsWith("x-lovable-aig-")) headers.set(key, value);
        });
        return new Response(upstream.body, {
          status: upstream.status,
          headers,
        });
      },
    },
  },
});
