import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/shopify";
import { wheelsQuery } from "@/lib/wheels";
import { useCartStore } from "@/stores/cartStore";
import { TryOn } from "@/components/TryOn";

export const Route = createFileRoute("/product/$handle")({
  head: () => ({
    meta: [
      { title: "Wheel details — Aurum Wheels" },
      { name: "description", content: "View this wheel, try it on your own car with AI, and add it to your cart." },
      { property: "og:title", content: "Wheel details — Aurum Wheels" },
      { property: "og:description", content: "Try this wheel on your car with AI, then buy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { handle } = Route.useParams();
  const { data: wheels = [], isLoading } = useQuery(wheelsQuery);
  const [variantIdx, setVariantIdx] = useState(0);
  const addItem = useCartStore((s) => s.addItem);
  const cartLoading = useCartStore((s) => s.isLoading);

  const wheel = wheels.find((w) => w.slug === handle);
  if (isLoading) return <div className="p-24 text-center text-muted-foreground">Loading…</div>;
  if (!wheel)
    return (
      <div className="p-24 text-center">
        <p className="mb-4 text-muted-foreground">Wheel not found.</p>
        <Link to="/wheels" className="text-primary">Back to wheels</Link>
      </div>
    );

  const product = wheel.product;
  const variants = product?.node.variants.edges.map((e) => e.node) ?? [];
  const variant = variants[variantIdx];

  const add = async () => {
    if (!product || !variant) return;
    await addItem({ product, variantId: variant.id, variantTitle: variant.title, price: variant.price, quantity: 1, selectedOptions: variant.selectedOptions || [] });
    toast.success(`${wheel.title} added to cart`, { position: "top-center" });
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="grid gap-12 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-lg border bg-card">
          <img src={wheel.image_url} alt={wheel.title} className="h-full w-full object-cover" />
        </div>
        <div className="flex flex-col gap-5">
          <h1 className="text-6xl">{wheel.title}</h1>
          <p className="text-2xl text-primary">{variant ? formatPrice(variant.price.amount, variant.price.currencyCode) : "Coming soon"}</p>
          <p className="text-muted-foreground">{wheel.description}</p>
          {variants.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {variants.map((v, i) => (
                <Button key={v.id} size="sm" variant={i === variantIdx ? "default" : "outline"} onClick={() => setVariantIdx(i)}>
                  {v.title}
                </Button>
              ))}
            </div>
          )}
          <Button size="lg" className="w-fit shadow-gold" onClick={add} disabled={cartLoading || !variant?.availableForSale}>
            {cartLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add to cart"}
          </Button>
        </div>
      </div>
      <section className="mt-24">
        <h2 className="mb-8 text-5xl">Try it on your car</h2>
        <TryOn wheels={wheels} initialSlug={handle} />
      </section>
    </div>
  );
}
