import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/garage")({
  head: () => ({
    meta: [
      { title: "My Garage — Aurum Wheels" },
      { name: "description", content: "Your saved wheel try-on pictures." },
      { property: "og:title", content: "My Garage — Aurum Wheels" },
      { property: "og:description", content: "Your saved wheel try-on pictures." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Garage,
});

async function loadGarage() {
  const { data: u } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", u.user!.id).maybeSingle();
  const { data: rows, error } = await supabase.from("try_ons").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  const items = await Promise.all(
    (rows ?? []).map(async (r) => {
      const { data } = await supabase.storage.from("try-ons").createSignedUrl(r.image_path, 3600);
      return { ...r, url: data?.signedUrl ?? "" };
    }),
  );
  return { name: profile?.display_name ?? u.user?.email ?? "", items };
}

function Garage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["try-ons"], queryFn: loadGarage });

  const remove = async (id: string, path: string) => {
    await supabase.storage.from("try-ons").remove([path]);
    await supabase.from("try_ons").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["try-ons"] });
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <h1 className="text-5xl">{data?.name ? `${data.name}'s garage` : "My garage"}</h1>
      <p className="mb-10 mt-2 text-muted-foreground">Your saved try-on pictures.</p>
      {isLoading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : !data?.items.length ? (
        <div className="rounded-xl border border-dashed p-16 text-center">
          <p className="mb-4 text-muted-foreground">No saved try-ons yet.</p>
          <Button asChild><Link to="/try-on">Try wheels on my car</Link></Button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((t) => (
            <div key={t.id} className="overflow-hidden rounded-xl border bg-card">
              <img src={t.url} alt={t.product_title} className="aspect-[4/3] w-full object-cover" loading="lazy" />
              <div className="flex items-center justify-between gap-2 p-4">
                <Link to="/product/$handle" params={{ handle: t.product_handle }} className="font-medium hover:text-primary">
                  {t.product_title}
                </Link>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" asChild>
                    <a href={t.url} download aria-label="Download"><Download className="h-4 w-4" /></a>
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => remove(t.id, t.image_path)} aria-label="Delete">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
