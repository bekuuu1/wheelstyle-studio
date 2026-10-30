import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editImage, imageSettings } from "@/lib/image-gateway.server";

describe("Gemini wheel try-on request", () => {
  beforeEach(() => {
    Object.defineProperty(File.prototype, "arrayBuffer", { configurable: true, value() {
      return new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => reader.result instanceof ArrayBuffer ? resolve(reader.result) : reject(new Error("Invalid file"));
        reader.onerror = reject;
        reader.readAsArrayBuffer(this);
      });
    } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("uses Gemini with ordered car and wheel image references", async () => {
    const request = vi.fn().mockResolvedValue(new Response(""));
    vi.stubGlobal("fetch", request);
    const form = new FormData();
    form.append("prompt", "Fit the second image's rim onto the first image's car.");
    form.append("image[]", new File(["car"], "car.jpg", { type: "image/jpeg" }));
    form.append("image[]", new File(["wheel"], "wheel.png", { type: "image/png" }));
    await editImage({ ...imageSettings, apiKey: "test-key" }, form);
    const call = request.mock.calls[0];
    if (!call) throw new Error("No Gemini request sent");
    const [url, init] = call;
    const payload = JSON.parse(init.body);
    expect(url).toBe("https://ai.gateway.lovable.dev/v1/images/generations");
    expect(payload.model).toBe("google/gemini-3-pro-image");
    expect(payload.messages[0].content[1].image_url.url).toBe("data:image/jpeg;base64,Y2Fy");
    expect(payload.messages[0].content[2].image_url.url).toBe("data:image/png;base64,d2hlZWw=");
    expect(payload.stream).toBe(true);
    expect(payload).not.toHaveProperty("partial_images");
  });

  it("preserves the same references on the existing non-streaming recovery path", async () => {
    const request = vi.fn().mockResolvedValue(new Response(""));
    vi.stubGlobal("fetch", request);
    const form = new FormData();
    form.append("prompt", "Fit the wheel.");
    form.append("image[]", new File(["car"], "car.jpg", { type: "image/jpeg" }));
    form.set("stream", "false");
    await editImage({ ...imageSettings, apiKey: "test-key" }, form);
    const call = request.mock.calls[0];
    if (!call) throw new Error("No Gemini request sent");
    const payload = JSON.parse(call[1].body);
    expect(payload).not.toHaveProperty("stream");
    expect(payload.messages[0].content[1].image_url.url).toBe("data:image/jpeg;base64,Y2Fy");
  });
});