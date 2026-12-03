import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { recipes as initialRecipes } from "@/lib/recipes";
import type { SearchResult } from "@/lib/search";

export function ResultLink({
  result,
  className,
  children,
  onClick,
}: {
  result: SearchResult;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  if (result.kind === "receita" && initialRecipes.some((recipe) => recipe.slug === result.slug)) {
    return (
      <a href={"/#" + encodeURIComponent(result.slug)} className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  const props = { className, onClick, params: { slug: result.slug } };
  if (result.kind === "artigo") {
    return (
      <Link to="/artigos/$slug" {...props}>
        {children}
      </Link>
    );
  }
  if (result.kind === "receita") {
    return (
      <Link to="/receitas/$slug" {...props}>
        {children}
      </Link>
    );
  }
  return (
    <Link to="/dicionario/$slug" {...props}>
      {children}
    </Link>
  );
}
