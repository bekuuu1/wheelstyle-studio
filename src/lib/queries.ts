import { queryOptions } from "@tanstack/react-query";
import { fetchProducts } from "@/lib/shopify";

export const productsQuery = queryOptions({ queryKey: ["products"], queryFn: () => fetchProducts(24) });
