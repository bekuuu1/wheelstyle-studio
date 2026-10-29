import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchProducts, type ShopifyProduct } from "@/lib/shopify";

export interface Wheel {
  id: string;
  slug: string;
  title: string;
  description: string;
  image_url: string;
  shopify_handle: string | null;
  visible: boolean;
  featured: boolean;
  sort_order: number;
  product: ShopifyProduct | null;
}

export async function fetchWheels(): Promise<Wheel[]> {
  const [{ data, error }, products] = await Promise.all([
    supabase.from("wheels").select("*").order("sort_order").order("created_at"),
    fetchProducts(100).catch(() => [] as ShopifyProduct[]),
  ]);
  if (error) throw error;
  return (data ?? []).map((w) => ({
    ...w,
    product: products.find((p) => p.node.handle === w.shopify_handle) ?? null,
  }));
}

export const wheelsQuery = queryOptions({ queryKey: ["wheels"], queryFn: fetchWheels });

export function wheelPrice(w: Wheel) {
  return w.product?.node.priceRange.minVariantPrice ?? null;
}
