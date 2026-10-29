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

export function TryOn({ wheels, initialSlug }: { wheels: Wheel[]; initialSlug?: string }) {
  const [carFile, setCarFile] = useState<File | null>(null);
  const [carPreview, setCarPreview] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | undefined>(initialSlug);
  const [result, setResult] = useState<string | null>(null);
  const [isFinal, setIsFinal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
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
    setResult(null);
  };

  const run = async () => {
    if (!carFile || !wheel) return;
    setBusy(true);
    setResult(null);
    setIsFinal(false);
    setSaved(false);
    try {
      const form = new FormData();
      form.append("car", carFile);
      form.append("wheelUrl", wheel.image_url);
      await streamImage("/api/try-on", form, (src, final) => {
        setResult(src);
        setIsFinal(final);
      });
    } catch (e) {
      toast.error("Try-on failed", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!user || !result || !wheel) return;
    setSaving(true);
    try {
      const blob = await (await fetch(result)).blob();
      const path = `${user.id}/${crypto.randomUUID()}.png`;
      const up = await supabase.storage.from("try-ons").upload(path, blob, { contentType: "image/png" });
      if (up.error) throw up.error;
      const ins = await supabase.from("try_ons").insert({ product_handle: wheel.slug, product_title: wheel.title, image_path: path });
      if (ins.error) throw ins.error;
      setSaved(true);
      toast.success("Saved to your garage");
    } catch (e) {
      toast.error("Could not save", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setSaving(false);
    }
  };

  const buy = async () => {
    const product = wheel?.product;
    const variant = product?.node.variants.edges[0]?.node;
    if (!product || !variant) return;
    await addItem({ product, variantId: variant.id, variantTitle: variant.title, price: variant.price, quantity: 1, selectedOptions: variant.selectedOptions || [] });
    toast.success(`${wheel.title} added to cart`, { position: "top-center" });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-card">
        {result ? (
          <img src={result} alt="Your car with new wheels" className={cn("h-full w-full object-contain transition-[filter] duration-700", isFinal ? "blur-0" : "blur-2xl")} />
        ) : carPreview ? (
          <img src={carPreview} alt="Your car" className="h-full w-full object-contain" />
        ) : (
          <button onClick={() => inputRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted-foreground transition-colors hover:text-foreground">
            <Upload className="h-10 w-10" />
            <span className="text-lg">Upload a photo of your car</span>
            <span className="text-sm">Side view works best</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-background/80 py-3 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-primary" /> Fitting your wheels…
          </div>
        )}
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Choose a wheel</p>
        {wheels.length === 0 ? (
          <p className="text-muted-foreground">No wheels yet</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {wheels.map((w) => (
              <button
                key={w.id}
                onClick={() => setSelected(w.slug)}
                className={cn("aspect-square overflow-hidden rounded-md border-2 bg-card transition-colors", wheel?.slug === w.slug ? "border-primary" : "border-transparent hover:border-border")}
                title={w.title}
              >
                <img src={w.image_url} alt={w.title} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
        {wheel && (
          <div>
            <h3 className="text-2xl">{wheel.title}</h3>
            <p className="text-primary">{price ? `From ${formatPrice(price.amount, price.currencyCode)}` : "Coming soon"}</p>
          </div>
        )}
        <Button variant="outline" onClick={() => inputRef.current?.click()}>
          <Upload className="mr-2 h-4 w-4" /> {carFile ? "Change photo" : "Upload car photo"}
        </Button>
        <Button size="lg" className="shadow-gold" onClick={run} disabled={!carFile || !wheel || busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="mr-2 h-4 w-4" />Try it on</>}
        </Button>
        {result && isFinal && (
          <>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={buy} disabled={cartLoading || !wheel?.product}>
                <ShoppingBag className="mr-2 h-4 w-4" /> {wheel?.product ? "I like it — buy" : "Not for sale yet"}
              </Button>
              <Button variant="outline" size="icon" asChild>
                <a href={result} download="my-car-new-wheels.png" aria-label="Download"><Download className="h-4 w-4" /></a>
              </Button>
            </div>
            {user ? (
              <Button variant="secondary" onClick={save} disabled={saving || saved}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Bookmark className="mr-2 h-4 w-4" />{saved ? "Saved to garage" : "Save to my garage"}</>}
              </Button>
            ) : (
              <Button variant="secondary" asChild>
                <Link to="/auth"><Bookmark className="mr-2 h-4 w-4" />Sign in to save</Link>
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
