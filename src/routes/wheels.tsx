import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/ProductCard";
import { wheelsQuery } from "@/lib/wheels";

export const Route = createFileRoute("/wheels")({
  head: () => ({
    meta: [
      { title: "Wheels — Aurum Wheels" },
      { name: "description", content: "Browse our full collection of premium wheels." },
      { property: "og:title", content: "Wheels — Aurum Wheels" },
      { property: "og:description", content: "Browse our full collection of premium wheels." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Wheels,
});

function Wheels() {
  const { data: wheels = [], isLoading } = useQuery(wheelsQuery);
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <h1 className="mb-10 text-5xl">The collection</h1>
      {isLoading ? (
        <p className="text-muted-foreground">Loading wheels…</p>
      ) : wheels.length === 0 ? (
        <div className="rounded-xl border border-dashed p-16 text-center text-muted-foreground">No wheels yet</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {wheels.map((w) => <ProductCard key={w.id} wheel={w} />)}
        </div>
      )}
    </div>
  );
}
