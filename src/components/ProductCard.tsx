import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatPrice, type ShopifyProduct } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";

export function ProductCard({ product }: { product: ShopifyProduct }) {
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const variant = product.node.variants.edges[0]?.node;
  const image = product.node.images.edges[0]?.node;

  const add = async () => {
    if (!variant) return;
    await addItem({ product, variantId: variant.id, variantTitle: variant.title, price: variant.price, quantity: 1, selectedOptions: variant.selectedOptions || [] });
    toast.success(`${product.node.title} added to cart`, { position: "top-center" });
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-lg border bg-card">
      <Link to="/product/$handle" params={{ handle: product.node.handle }} className="block aspect-square overflow-hidden bg-secondary">
        {image && <img src={image.url} alt={image.altText ?? product.node.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <Link to="/product/$handle" params={{ handle: product.node.handle }}>
          <h3 className="text-2xl">{product.node.title}</h3>
        </Link>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.node.description}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-semibold text-primary">{formatPrice(product.node.priceRange.minVariantPrice.amount, product.node.priceRange.minVariantPrice.currencyCode)}</span>
          <Button size="sm" variant="outline" onClick={add} disabled={isLoading || !variant}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add to cart"}
          </Button>
        </div>
      </div>
    </div>
  );
}
