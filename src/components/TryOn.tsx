import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Upload, Sparkles, Loader2, Download, ShoppingBag, Bookmark } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { streamImage } from "@/lib/stream-image";
import { formatPrice } from "@/lib/shopify";
import { wheelPrice, type Wheel } from "@/lib/wheels";
import { useCartStore } from "@/stores/cartStore";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";

type TryOnResult = {
  id: string;
  wheel: Wheel;
  src: string | null;
  status: "creating" | "complete" | "failed";
  error?: string;
  saving: boolean;
  saved: boolean;
};

export function TryOn({ wheels, initialSlug }: { wheels: Wheel[]; initialSlug?: string }) {
  const [carFile, setCarFile] = useState<File | null>(null);
  const [carPreview, setCarPreview] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | undefined>(initialSlug);
  const [results, setResults] = useState<TryOnResult[]>([]);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const addItem = useCartStore((s) => s.addItem);
  const cartLoading = useCartStore((s) => s.isLoading);
  const { user } = useSession();

  const wheel = wheels.find((w) => w.slug === selected) ?? wheels[0];
  const price = wheel ? wheelPrice(wheel) : null;

  const onFile = (file?: File) => {
    if (!file) return;
    setCarFile(file);
    setCarPreview(URL.createObjectURL(file));
  };

  const updateResult = (id: string, patch: Partial<TryOnResult>) => {
    setResults((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  };

  const run = async () => {
    if (!carFile || !wheel) return;
    const id = crypto.randomUUID();
    setBusy(true);
    setResults((current) => [...current, { id, wheel, src: null, status: "creating", saving: false, saved: false }]);
    try {
      const form = new FormData();
      form.append("car", carFile);
      form.append("wheelUrl", wheel.image_url);
      await streamImage("/api/try-on", form, (src, final) => {
        updateResult(id, { src, status: final ? "complete" : "creating" });
      });
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      updateResult(id, { status: "failed", error });
      toast.error("Try-on failed", { description: error });
    } finally {
      setBusy(false);
    }
  };

  const save = async (result: TryOnResult) => {
    if (!user || !result.src || result.status !== "complete") return;
    updateResult(result.id, { saving: true });
    try {
      const blob = await (await fetch(result.src)).blob();
      const path = `${user.id}/${crypto.randomUUID()}.png`;
      const up = await supabase.storage.from("try-ons").upload(path, blob, { contentType: "image/png" });
      if (up.error) throw up.error;
      const ins = await supabase.from("try_ons").insert({ product_handle: result.wheel.slug, product_title: result.wheel.title, image_path: path });
      if (ins.error) throw ins.error;
      updateResult(result.id, { saved: true });
      toast.success("Saved to your garage");
    } catch (e) {
      toast.error("Could not save", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      updateResult(result.id, { saving: false });
    }
  };

  const buy = async (resultWheel: Wheel) => {
    const product = resultWheel.product;
    const variant = product?.node.variants.edges[0]?.node;
    if (!product || !variant) return;
    await addItem({ product, variantId: variant.id, variantTitle: variant.title, price: variant.price, quantity: 1, selectedOptions: variant.selectedOptions || [] });
    toast.success(`${resultWheel.title} added to cart`, { position: "top-center" });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-8">
      <div>
        {carPreview && <h2 className="mb-3 text-2xl">Original photo</h2>}
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-card">
        {carPreview ? (
          <img src={carPreview} alt="Your car" className="h-full w-full object-contain" />
        ) : (
          <Button variant="ghost" onClick={() => inputRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-3 whitespace-normal text-muted-foreground transition-colors hover:text-foreground">
            <Upload className="h-10 w-10" />
            <span className="text-lg">Upload a photo of your car</span>
            <span className="text-sm">Side view works best</span>
          </Button>
        )}
        <input ref={inputRef} aria-label="Upload car photo" type="file" accept="image/*" className="hidden" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
      </div>
      {results.length > 0 && <section aria-label="Generated try-ons" className="space-y-8">
        <h2 className="text-3xl">Your try-ons</h2>
        {results.map((result, index) => <article key={result.id} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-2xl">{index + 1}. {result.wheel.title}</h3>
            <span className="text-sm text-muted-foreground">{result.status === "creating" ? "Creating with Gemini…" : result.status === "failed" ? "Could not create image" : "Created with Gemini"}</span>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-card">
            {result.src && <img src={result.src} alt={`Your car with ${result.wheel.title}`} className={cn("h-full w-full object-contain transition-[filter] duration-700", result.status === "complete" ? "blur-0" : "blur-2xl")} />}
            {result.status === "creating" && <div role="status" className="absolute inset-0 flex items-center justify-center gap-2 bg-background/60 text-sm"><Loader2 className="h-5 w-5 animate-spin text-primary" /> Fitting your wheels…</div>}
            {result.status === "failed" && <div role="alert" className="absolute inset-0 flex items-center justify-center bg-background/90 p-6 text-center text-sm text-destructive">{result.error}</div>}
          </div>
          {result.status === "complete" && result.src && <div className="flex flex-wrap gap-2">
            <Button onClick={() => buy(result.wheel)} disabled={cartLoading || !result.wheel.product}><ShoppingBag className="mr-2 h-4 w-4" />{result.wheel.product ? "I like it — buy" : "Not for sale yet"}</Button>
            <Button variant="outline" size="icon" asChild><a href={result.src} download={`my-car-${result.wheel.slug}-${index + 1}.png`} aria-label={`Download try-on ${index + 1}`}><Download className="h-4 w-4" /></a></Button>
            {user ? <Button variant="secondary" onClick={() => save(result)} disabled={result.saving || result.saved}>{result.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Bookmark className="mr-2 h-4 w-4" />{result.saved ? "Saved to garage" : "Save to my garage"}</>}</Button> : <Button variant="secondary" asChild><Link to="/auth"><Bookmark className="mr-2 h-4 w-4" />Sign in to save</Link></Button>}
          </div>}
        </article>)}
      </section>}
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Choose a wheel</p>
        {wheels.length === 0 ? (
          <p className="text-muted-foreground">No wheels yet</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {wheels.map((w) => (
               <Button
                 variant="ghost"
                key={w.id}
                onClick={() => setSelected(w.slug)}
                 className={cn("h-auto aspect-square overflow-hidden rounded-md border-2 bg-card p-0 transition-colors", wheel?.slug === w.slug ? "border-primary" : "border-transparent hover:border-border")}
                title={w.title}
                 aria-label={w.title}
              >
                <img src={w.image_url} alt={w.title} className="h-full w-full object-cover" />
               </Button>
            ))}
          </div>
        )}
        {wheel && (
          <div>
            <h3 className="text-2xl">{wheel.title}</h3>
            <p className="text-primary">{price ? `From ${formatPrice(price.amount, price.currencyCode)}` : "Coming soon"}</p>
          </div>
        )}
        <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={busy}>
          <Upload className="mr-2 h-4 w-4" /> {carFile ? "Change photo" : "Upload car photo"}
        </Button>
        <Button size="lg" className="shadow-gold" onClick={run} disabled={!carFile || !wheel || busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="mr-2 h-4 w-4" />Try it on</>}
        </Button>
      </div>
    </div>
  );
}
