import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BookOpen,
  ChefHat,
  ChevronRight,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Library,
  Menu,
  Settings2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const sections = [
  { to: "/admin", label: "Revista e artigos", description: "Redação", icon: FileText },
  {
    to: "/editor-culinario",
    label: "Receitas e dicionário",
    description: "Conhecimento",
    icon: ChefHat,
  },
  { to: "/gestao", label: "Ensino, acervo e planos", description: "Academia", icon: GraduationCap },
] as const;

export function AdminShell({ pathname, children }: { pathname: string; children: ReactNode }) {
  const auth = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);
  const current = sections.find((section) => section.to === pathname) ?? sections[0];
  const accountLabel = auth.user?.email ?? "Minha conta";
  const initials = accountLabel === "Minha conta" ? "B" : accountLabel.slice(0, 2).toUpperCase();
  return (
    <div className="base-admin">
      <aside id="admin-navigation" className="admin-sidebar" data-open={menuOpen}>
        <Link
          to="/admin"
          className="admin-brand"
          onClick={() => setMenuOpen(false)}
          aria-label="BASE — gestão editorial"
        >
          <span>
            BASE<span className="admin-brand-dot">.</span>
          </span>
          <small>ESTÚDIO EDITORIAL</small>
        </Link>
        <div className="admin-workspace-label">
          <LayoutDashboard size={15} /> Espaço de gestão
        </div>
        <p className="admin-nav-caption">PUBLICAR & ENSINAR</p>
        <nav aria-label="Gestão da BASE" className="admin-navigation">
          {sections.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              aria-current={pathname === to ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={19} strokeWidth={1.6} />
              <span>{label}</span>
              <ChevronRight size={14} />
            </Link>
          ))}
        </nav>
        {auth.roles.some((role) => role === "admin" || role === "superadmin") && (
          <a className="admin-portal-link" href="/gestao#estatisticas">
            Estatísticas de visitas
          </a>
        )}
        {auth.roles.some((role) => role === "admin" || role === "superadmin") && (
          <a className="admin-portal-link" href="/gestao#home-e-vitrine">
            Home, loja e profissionais
          </a>
        )}
        <p className="admin-nav-caption">EXPLORAR O PORTAL</p>
        <nav aria-label="Recursos públicos" className="admin-navigation admin-navigation-secondary">
          <Link to="/academia">
            <BookOpen size={18} /> Academia
          </Link>
          <Link to="/biblioteca">
            <Library size={18} /> Biblioteca
          </Link>
          <Link to="/ferramentas">
            <UtensilsCrossed size={18} /> Ferramentas
          </Link>
          <Link to="/conta">
            <Settings2 size={18} /> Minha conta
          </Link>
        </nav>
        <div className="admin-sidebar-footer">
          <span>Conhecimento que transforma.</span>
          <Link to="/">
            Visitar a BASE <ArrowUpRight size={16} />
          </Link>
        </div>
      </aside>
      <div className="admin-main-column">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-toggle"
            ref={menuButton}
            aria-label={menuOpen ? "Fechar navegação" : "Abrir navegação administrativa"}
            aria-expanded={menuOpen}
            aria-controls="admin-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <div className="admin-breadcrumb">
            <span>Gestão</span>
            <ChevronRight size={13} />
            <strong>{current.description}</strong>
          </div>
          <div className="admin-topbar-actions">
            <Link to="/" className="admin-portal-link">
              Ver portal <ArrowUpRight size={15} />
            </Link>
            <span className="admin-topbar-divider" />
            <Link to="/conta" className="admin-account" aria-label="Abrir minha conta">
              <span className="admin-avatar">{initials}</span>
              <span>
                <strong>Sua conta</strong>
                <small>{accountLabel}</small>
              </span>
            </Link>
          </div>
        </header>
        <div id="conteudo-principal" tabIndex={-1} className="admin-content">
          {children}
        </div>
        <footer className="admin-bottom-bar">
          <span>BASE · Portal Gastronômico</span>
          <span>Conteúdo com propósito. Gestão com clareza.</span>
        </footer>
      </div>
    </div>
  );
}
