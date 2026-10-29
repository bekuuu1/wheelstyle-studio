import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/shopify";
import { wheelPrice, type Wheel } from "@/lib/wheels";
import { useCartStore } from "@/stores/cartStore";

export function ProductCard({ wheel }: { wheel: Wheel }) {
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const product = wheel.product;
  const variant = product?.node.variants.edges[0]?.node;
  const price = wheelPrice(wheel);

  const add = async () => {
    if (!product || !variant) return;
    await addItem({ product, variantId: variant.id, variantTitle: variant.title, price: variant.price, quantity: 1, selectedOptions: variant.selectedOptions || [] });
    toast.success(`${wheel.title} added to cart`, { position: "top-center" });
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-lg border bg-card">
      <Link to="/product/$handle" params={{ handle: wheel.slug }} className="block aspect-square overflow-hidden bg-card">
        <img src={wheel.image_url} alt={wheel.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <Link to="/product/$handle" params={{ handle: wheel.slug }}>
          <h3 className="text-2xl">{wheel.title}</h3>
        </Link>
        <p className="line-clamp-2 text-sm text-muted-foreground">{wheel.description}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-semibold text-primary">{price ? `From ${formatPrice(price.amount, price.currencyCode)}` : "Coming soon"}</span>
          <Button size="sm" variant="outline" onClick={add} disabled={isLoading || !variant}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add to cart"}
          </Button>
        </div>
      </div>
    </div>
  );
}
