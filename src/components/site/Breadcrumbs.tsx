import { Link } from "@tanstack/react-router";

export type Crumb = { label: string; to?: "/" | "/dicionario"; section?: string };

export function Breadcrumbs({ items }: { items: Array<Crumb> }) {
  return (
    <nav aria-label="Trilha de navegação" className="text-xs text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((c, i) => (
          <li key={c.label} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {c.section ? (
              <Link
                to="/secao/$slug"
                params={{ slug: c.section }}
                className="hover:text-foreground"
              >
                {c.label}
              </Link>
            ) : c.to ? (
              <Link to={c.to} className="hover:text-foreground">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-foreground">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.path,
    })),
  };
}
