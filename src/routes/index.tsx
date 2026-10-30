import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Upload, CircleDot, ShoppingBag } from "lucide-react";
import hero from "@/assets/hero-wheel.jpg";
import { ProductCard } from "@/components/ProductCard";
import { wheelsQuery } from "@/lib/wheels";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aurum Wheels — Try premium rims on your own car" },
      { name: "description", content: "Upload a photo of your car, see our luxury wheels fitted on it with AI, and buy the set you love." },
      { property: "og:title", content: "Aurum Wheels — Try rims on your car" },
      { property: "og:description", content: "Upload your car, try on premium wheels with AI, then buy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  { icon: Upload, title: "Upload your car", text: "A side photo works best." },
  { icon: CircleDot, title: "Pick a wheel", text: "AI fits it on your car." },
  { icon: ShoppingBag, title: "Love it? Buy it", text: "Secure checkout in one click." },
];

function Index() {
  const { data: wheels = [] } = useQuery(wheelsQuery);
  const featured = wheels.filter((w) => w.featured).slice(0, 3);

  return (
    <>
      <section className="relative flex min-h-[75vh] items-center overflow-hidden">
        <img src={hero} alt="Luxury car wheel" width={1920} height={1088} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-fade" />
        <div className="relative mx-auto w-full max-w-7xl px-6">
          <p className="mb-4 text-xs uppercase tracking-[0.4em] text-primary">Forged · Chrome · Gold</p>
          <h1 className="max-w-2xl text-6xl leading-[0.95] md:text-8xl">
            See them on <em className="text-primary">your</em> car first.
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">
            Upload a photo of your car, pick a wheel, and our AI fits it in seconds.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/try-on" className="inline-flex items-center rounded-md bg-primary px-8 py-4 font-semibold text-primary-foreground shadow-gold transition-opacity hover:opacity-90">
              Try wheels on my car
            </Link>
            <Link to="/wheels" className="inline-flex items-center rounded-md border bg-card px-8 py-4 font-semibold transition-colors hover:bg-secondary">
              Browse wheels
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-6 py-20 md:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.title} className="rounded-xl border bg-card p-6">
            <s.icon className="mb-4 h-8 w-8 text-primary" />
            <h3 className="text-2xl">{i + 1}. {s.title}</h3>
            <p className="text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pb-24">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="text-5xl">Featured</h2>
            <Link to="/wheels" className="text-primary hover:underline">See all</Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((w) => <ProductCard key={w.id} wheel={w} />)}
          </div>
        </section>
      )}
    </>
  );
}
