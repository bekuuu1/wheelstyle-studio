import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { TryOn } from "@/components/TryOn";
import { wheelsQuery } from "@/lib/wheels";

export const Route = createFileRoute("/try-on")({
  head: () => ({
    meta: [
      { title: "Try On — Aurum Wheels" },
      { name: "description", content: "Upload your car photo and see our wheels on it with AI." },
      { property: "og:title", content: "Try On — Aurum Wheels" },
      { property: "og:description", content: "See our wheels on your own car with AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TryOnPage,
});

function TryOnPage() {
  const { data: wheels = [] } = useQuery(wheelsQuery);
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <h1 className="text-5xl">Try wheels on your car</h1>
      <ol className="mb-10 mt-4 flex flex-wrap gap-6 text-sm text-muted-foreground">
        <li><span className="font-semibold text-primary">1.</span> Upload a photo</li>
        <li><span className="font-semibold text-primary">2.</span> Pick a wheel</li>
        <li><span className="font-semibold text-primary">3.</span> Press “Try it on”</li>
      </ol>
      <TryOn wheels={wheels} />
    </div>
  );
}
