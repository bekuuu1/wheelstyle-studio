import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import hero from "@/assets/hero-wheel.jpg";
import { fetchProducts } from "@/lib/shopify";
import { ProductCard } from "@/components/ProductCard";
import { TryOn } from "@/components/TryOn";

export const productsQuery = queryOptions({ queryKey: ["products"], queryFn: () => fetchProducts(24) });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aurum Wheels — Try premium rims on your own car" },
      { name: "description", content: "Upload a photo of your car, see our luxury wheels fitted on it with AI, and buy the set you love." },
      { property: "og:title", content: "Aurum Wheels — Try rims on your car" },
      { property: "og:description", content: "Upload your car, try on premium wheels with AI, then buy." },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: products = [], isLoading } = useQuery(productsQuery);

  return (
    <>
      <section className="relative flex min-h-[85vh] items-center overflow-hidden">
        <img src={hero} alt="Luxury car wheel" width={1920} height={1088} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-fade" />
        <div className="relative mx-auto w-full max-w-7xl px-6">
          <p className="mb-4 text-xs uppercase tracking-[0.4em] text-primary">Forged · Chrome · Gold</p>
          <h1 className="max-w-2xl text-6xl leading-[0.95] md:text-8xl">
            See them on <em className="text-chrome">your</em> car first.
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">
            Upload a photo of your car, pick a wheel, and our AI fits it in seconds. Love it? Buy it.
          </p>
          <a href="#try-on" className="mt-10 inline-flex items-center rounded-md bg-primary px-8 py-4 font-semibold text-primary-foreground shadow-gold transition-opacity hover:opacity-90">
            Try wheels on my car
          </a>
        </div>
      </section>

      <section id="try-on" className="mx-auto max-w-7xl scroll-mt-20 px-6 py-24">
        <h2 className="mb-2 text-5xl">Virtual fitting</h2>
        <p className="mb-10 text-muted-foreground">Your photo is only used to create your preview.</p>
        <TryOn products={products} />
      </section>

      <section id="wheels" className="mx-auto max-w-7xl px-6 pb-24">
        <h2 className="mb-10 text-5xl">The collection</h2>
        {isLoading ? (
          <p className="text-muted-foreground">Loading wheels…</p>
        ) : products.length === 0 ? (
          <div className="rounded-lg border border-dashed p-16 text-center text-muted-foreground">No products found</div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => <ProductCard key={p.node.id} product={p} />)}
          </div>
        )}
      </section>
    </>
  );
}
