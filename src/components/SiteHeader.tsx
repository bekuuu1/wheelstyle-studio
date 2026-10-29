import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Sparkles, CircleDot, Car, LogIn, LogOut, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CartDrawer } from "@/components/CartDrawer";
import { useSession } from "@/hooks/useSession";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { supabase } from "@/integrations/supabase/client";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/try-on", label: "Try On", icon: Sparkles },
  { to: "/wheels", label: "Wheels", icon: CircleDot },
  { to: "/garage", label: "My Garage", icon: Car },
] as const;

export function SiteHeader() {
  const { user } = useSession();
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const signOut = async () => {
    await qc.cancelQueries();
    qc.removeQueries({ queryKey: ["try-ons"] });
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6">
        <Link to="/" className="font-display text-2xl tracking-wide">
          <span className="text-chrome">AURUM</span> <span className="text-primary">Wheels</span>
        </Link>
        <nav className="hidden items-center gap-1 rounded-full bg-secondary p-1 md:flex">
          {tabs.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              activeOptions={{ exact: true }}
              className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-card data-[status=active]:text-foreground data-[status=active]:shadow-sm"
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button variant="outline" size="sm" asChild>
              <Link to="/admin"><Shield className="mr-2 h-4 w-4" /> Admin</Link>
            </Button>
          )}
          {user ? (
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" /> Sign out
            </Button>
          ) : (
            <Button variant="ghost" size="sm" asChild>
              <Link to="/auth"><LogIn className="mr-2 h-4 w-4" /> Sign in</Link>
            </Button>
          )}
          <CartDrawer />
        </div>
      </div>
      <nav className="grid grid-cols-4 border-t md:hidden">
        {tabs.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground data-[status=active]:text-primary"
          >
            <t.icon className="h-5 w-5" /> {t.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
