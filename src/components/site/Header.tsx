import { useCallback, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Search, User, X } from "lucide-react";
import { Logo } from "./Logo";
import { SearchPanel } from "./SearchPanel";
import { mainNav } from "./nav";
import { useAuth } from "@/lib/auth-context";

export function Header() {
  const { user, loading } = useAuth();
  const displayName =
    typeof user?.user_metadata?.["display_name"] === "string"
      ? user.user_metadata["display_name"].trim().split(/\s+/)[0]
      : "";
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  return (
    <header className="site-header">
      <div className="bg-forest text-forest-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2 text-xs">
          <p className="min-w-0 truncate">Gastronomia · Ciência · Cultura</p>
          <Link to="/conta" className="inline-flex shrink-0 items-center gap-1.5 hover:text-gold">
            <User className="size-3.5" aria-hidden />{" "}
            {loading
              ? "Verificando conta…"
              : user
                ? `Olá, ${displayName || "membro"} · Meu espaço`
                : "Entrar / conta gratuita"}
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5">
        <div className="grid grid-cols-[auto_1fr_auto] items-center py-4 md:py-4">
          <button
            type="button"
            className="p-2"
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            onClick={() => {
              setMenuOpen((v) => !v);
            }}
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          >
            {menuOpen ? (
              <X className="size-6" aria-hidden />
            ) : (
              <Menu className="size-6" aria-hidden />
            )}
          </button>
          <div className="text-center">
            <Logo />
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 p-2 text-sm"
            aria-expanded={searchOpen}
            onClick={() => {
              setSearchOpen((v) => !v);
            }}
          >
            <Search className="size-5" aria-hidden />
            <span className="hidden sm:inline">Buscar</span>
            <span className="sr-only sm:hidden">Buscar</span>
          </button>
        </div>

        <nav aria-label="Seções principais" className="hidden border-y border-border md:block">
          <ul className="flex flex-wrap justify-center gap-x-8 py-3 text-sm tracking-wide">
            {mainNav.map((n) => (
              <li key={n.slug}>
                <Link
                  to="/secao/$slug"
                  params={{ slug: n.slug }}
                  className="hover:text-terracotta-strong"
                  activeProps={{ className: "text-terracotta-strong" }}
                >
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/dicionario"
                className="hover:text-terracotta-strong"
                activeProps={{ className: "text-terracotta-strong" }}
              >
                Dicionário
              </Link>
            </li>
          </ul>
          <div className="flex justify-center gap-6 pb-3 text-xs">
            <a href="/profissionais">Chefs & cozinheiros</a>
            <a href="/selecao">Seleção BASE · loja</a>
          </div>
        </nav>
      </div>

      {menuOpen && (
        <nav id="menu-mobile" aria-label="Menu" className="border-y border-border">
          <ul className="divide-y divide-border px-5">
            {mainNav.map((n) => (
              <li key={n.slug}>
                <Link
                  to="/secao/$slug"
                  params={{ slug: n.slug }}
                  onClick={() => {
                    setMenuOpen(false);
                  }}
                  className="block py-3 font-serif text-xl"
                >
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/dicionario"
                onClick={() => {
                  setMenuOpen(false);
                }}
                className="block py-3 font-serif text-xl"
              >
                Dicionário
              </Link>
            </li>
            <li>
              <a href="/profissionais" className="block py-3">
                Chefs & cozinheiros
              </a>
            </li>
            <li>
              <a href="/selecao" className="block py-3">
                Seleção BASE · loja
              </a>
            </li>
          </ul>
        </nav>
      )}

      {searchOpen && <SearchPanel onClose={closeSearch} />}
    </header>
  );
}
