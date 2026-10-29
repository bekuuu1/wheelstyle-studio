import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fetchProduct, fetchProducts, formatPrice } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import { TryOn } from "@/components/TryOn";

export const Route = createFileRoute("/product/$handle")({
  head: () => ({
    meta: [
      { title: "Wheel details — Aurum Wheels" },
      { name: "description", content: "View this wheel, try it on your own car with AI, and add it to your cart." },
      { property: "og:title", content: "Wheel details — Aurum Wheels" },
      { property: "og:description", content: "Try this wheel on your car with AI, then buy." },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { handle } = Route.useParams();
  const { data: product, isLoading } = useQuery({ queryKey: ["product", handle], queryFn: () => fetchProduct(handle) });
  const { data: all = [] } = useQuery({ queryKey: ["products"], queryFn: () => fetchProducts(24) });
  const [variantIdx, setVariantIdx] = useState(0);
  const addItem = useCartStore((s) => s.addItem);
  const cartLoading = useCartStore((s) => s.isLoading);

  if (isLoading) return <div className="p-24 text-center text-muted-foreground">Loading…</div>;
  if (!product)
    return (
      <div className="p-24 text-center">
        <p className="mb-4 text-muted-foreground">Wheel not found.</p>
        <Link to="/" className="text-primary">Back to collection</Link>
      </div>
    );

  const variants = product.node.variants.edges.map((e) => e.node);
  const variant = variants[variantIdx];
  const image = product.node.images.edges[0]?.node;

  const add = async () => {
    if (!variant) return;
    await addItem({ product, variantId: variant.id, variantTitle: variant.title, price: variant.price, quantity: 1, selectedOptions: variant.selectedOptions || [] });
    toast.success(`${product.node.title} added to cart`, { position: "top-center" });
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="grid gap-12 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-lg bg-secondary">
          {image && <img src={image.url} alt={image.altText ?? product.node.title} className="h-full w-full object-cover" />}
        </div>
        <div className="flex flex-col gap-5">
          <h1 className="text-6xl">{product.node.title}</h1>
          {variant && <p className="text-2xl text-primary">{formatPrice(variant.price.amount, variant.price.currencyCode)}</p>}
          <p className="text-muted-foreground">{product.node.description}</p>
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
        <TryOn products={all.length ? all : [product]} initialHandle={handle} />
      </section>
    </div>
  );
}
