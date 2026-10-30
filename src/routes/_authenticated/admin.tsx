import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Plus, Trash2, Pencil, Eye, EyeOff, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { allWheelsQuery, type Wheel } from "@/lib/wheels";
import { formatPrice } from "@/lib/shopify";
import { useIsAdmin } from "@/hooks/useIsAdmin";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Aurum Wheels" },
      { name: "description", content: "Manage wheels and customers." },
      { property: "og:title", content: "Admin — Aurum Wheels" },
      { property: "og:description", content: "Manage wheels and customers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { isAdmin, isLoading } = useIsAdmin();
  if (isLoading) return <div className="p-24 text-center text-muted-foreground">Loading…</div>;
  if (!isAdmin)
    return (
      <div className="p-24 text-center">
        <p className="mb-4 text-muted-foreground">This page is only for store admins.</p>
        <Link to="/" className="text-primary">Go home</Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <h1 className="mb-8 text-5xl">Store admin</h1>
      <Tabs defaultValue="wheels">
        <TabsList>
          <TabsTrigger value="wheels">Wheels</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
        </TabsList>
        <TabsContent value="wheels" className="mt-6"><WheelsAdmin /></TabsContent>
        <TabsContent value="customers" className="mt-6"><CustomersAdmin /></TabsContent>
      </Tabs>
    </div>
  );
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

type Draft = { id?: string; title: string; description: string; image_url: string; shopify_handle: string; visible: boolean; featured: boolean; sort_order: number };
const emptyDraft: Draft = { title: "", description: "", image_url: "", shopify_handle: "", visible: true, featured: false, sort_order: 0 };

function WheelsAdmin() {
  const qc = useQueryClient();
  const { data: wheels = [], isLoading } = useQuery(allWheelsQuery);
  const [draft, setDraft] = useState<Draft | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["wheels"] });

  const update = async (w: Wheel, patch: Partial<Draft>) => {
    const { error } = await supabase.from("wheels").update(patch).eq("id", w.id);
    if (error) toast.error(error.message);
    refresh();
  };

  const remove = async (w: Wheel) => {
    if (!confirm(`Delete ${w.title}?`)) return;
    const { error } = await supabase.from("wheels").delete().eq("id", w.id);
    if (error) toast.error(error.message);
    refresh();
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-muted-foreground">{wheels.length} wheels</p>
        <Button onClick={() => setDraft({ ...emptyDraft, sort_order: wheels.length + 1 })}><Plus className="mr-2 h-4 w-4" /> Add wheel</Button>
      </div>
      {isLoading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : (
        <div className="divide-y rounded-xl border bg-card">
          {wheels.map((w) => {
            const price = w.product?.node.priceRange.minVariantPrice;
            return (
              <div key={w.id} className="flex items-center gap-4 p-4">
                <img src={w.image_url} alt={w.title} className="h-16 w-16 rounded-md border object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{w.title} {!w.visible && <span className="text-xs text-muted-foreground">(hidden)</span>}</p>
                  <p className="text-sm text-muted-foreground">
                    {price ? `From ${formatPrice(price.amount, price.currencyCode)} · for sale` : "Try-on only · not linked to checkout"}
                  </p>
                </div>
                <Button variant="ghost" size="icon" title="Featured on home" onClick={() => update(w, { featured: !w.featured })}>
                  <Star className={w.featured ? "h-4 w-4 fill-primary text-primary" : "h-4 w-4"} />
                </Button>
                <Button variant="ghost" size="icon" title={w.visible ? "Hide" : "Show"} onClick={() => update(w, { visible: !w.visible })}>
                  {w.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" size="icon" title="Edit" onClick={() => setDraft({ id: w.id, title: w.title, description: w.description, image_url: w.image_url, shopify_handle: w.shopify_handle ?? "", visible: w.visible, featured: w.featured, sort_order: w.sort_order })}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" title="Delete" onClick={() => remove(w)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
      {draft && <WheelDialog draft={draft} onClose={() => setDraft(null)} onSaved={() => { setDraft(null); refresh(); }} />}
    </div>
  );
}

function WheelDialog({ draft, onClose, onSaved }: { draft: Draft; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState(draft);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "")}`;
      const up = await supabase.storage.from("wheel-images").upload(path, file, { contentType: file.type });
      if (up.error) throw up.error;
      const { data, error } = await supabase.storage.from("wheel-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      if (error || !data) throw error ?? new Error("No link");
      setD((x) => ({ ...x, image_url: data.signedUrl }));
    } catch (e) {
      toast.error("Upload failed", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!d.title || !d.image_url) {
      toast.error("Name and picture are required");
      return;
    }
    setSaving(true);
    const row = {
      title: d.title,
      description: d.description,
      image_url: d.image_url,
      shopify_handle: d.shopify_handle.trim() || null,
      visible: d.visible,
      featured: d.featured,
      sort_order: d.sort_order,
    };
    const { error } = d.id
      ? await supabase.from("wheels").update(row).eq("id", d.id)
      : await supabase.from("wheels").insert({ ...row, slug: `${slugify(d.title)}-${Math.random().toString(36).slice(2, 6)}` });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Wheel saved");
    onSaved();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="text-3xl">{d.id ? "Edit wheel" : "Add wheel"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Picture (front view, white background works best)</Label>
            <div className="flex items-center gap-3">
              {d.image_url && <img src={d.image_url} alt="" className="h-16 w-16 rounded-md border object-cover" />}
              <Input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0])} disabled={uploading} />
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Shopify product handle (for checkout)</Label>
            <Input placeholder="e.g. aurum-gold-mesh" value={d.shopify_handle} onChange={(e) => setD({ ...d, shopify_handle: e.target.value })} />
            <p className="text-xs text-muted-foreground">Leave empty to offer try-on only. Prices and sizes come from the linked Shopify product.</p>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm"><Switch checked={d.visible} onCheckedChange={(v) => setD({ ...d, visible: v })} /> Visible</label>
            <label className="flex items-center gap-2 text-sm"><Switch checked={d.featured} onCheckedChange={(v) => setD({ ...d, featured: v })} /> Featured</label>
          </div>
          <Button className="w-full" onClick={save} disabled={saving || uploading}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CustomersAdmin() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const [{ data: profiles, error }, { data: tries }] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("try_ons").select("user_id"),
      ]);
      if (error) throw error;
      return (profiles ?? []).map((p) => ({ ...p, tries: (tries ?? []).filter((t) => t.user_id === p.id).length }));
    },
  });
  if (isLoading) return <p className="text-muted-foreground">Loading…</p>;
  if (!data?.length) return <p className="text-muted-foreground">No customers yet.</p>;
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-secondary text-left text-muted-foreground">
          <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Joined</th><th className="p-3">Saved try-ons</th></tr>
        </thead>
        <tbody className="divide-y">
          {data.map((c) => (
            <tr key={c.id}>
              <td className="p-3">{c.display_name || "—"}</td>
              <td className="p-3">{c.email}</td>
              <td className="p-3">{new Date(c.created_at).toLocaleDateString()}</td>
              <td className="p-3">{c.tries}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
