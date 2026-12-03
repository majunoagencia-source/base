import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  UtensilsCrossed,
} from "lucide-react";
import type { Article, Recipe } from "@/content/types";
import { recipes as initialRecipes } from "@/lib/recipes";

type Cover = {
  title: string;
  href: string;
  image: string;
  alt: string;
  label: string;
  description: string;
  time: string;
  demonstration: boolean;
};
export function RecipeOpening({
  recipes,
  publications,
}: {
  recipes: Array<Recipe>;
  publications: Array<Article>;
}) {
  const [active, setActive] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const catalog: Array<Cover> = recipes.map((recipe) => ({
    title: recipe.title,
    href: "/receitas/" + recipe.slug,
    image: recipe.image.src,
    alt: recipe.image.alt,
    label: recipe.origin,
    description: recipe.dek,
    time: `${recipe.prepMinutes + recipe.cookMinutes + (recipe.restMinutes ?? 0)} min`,
    demonstration: !!recipe.demonstration,
  }));
  const cards = catalog.some((recipe) => !recipe.demonstration)
    ? catalog.filter((recipe) => !recipe.demonstration)
    : [
        ...catalog,
        ...initialRecipes.map((recipe) => ({
          title: recipe.title,
          href: "/#" + recipe.slug,
          image: "/base/" + recipe.image + ".jpg",
          alt: recipe.title,
          label: "Do nosso caderno",
          description: recipe.description,
          time: recipe.total,
          demonstration: true,
        })),
      ];
  const feature = cards[active % Math.max(cards.length, 1)];
  const sideStories: Array<Cover> =
    publications.length > 0
      ? publications.slice(0, 2).map((article) => ({
          title: article.title,
          href: "/artigos/" + article.slug,
          image: article.image.src,
          alt: article.image.alt,
          label: article.kicker,
          description: article.dek,
          time: `${article.readingMinutes} min de leitura`,
          demonstration: false,
        }))
      : cards.slice(1, 3);
  useEffect(() => {
    const element = strip.current;
    if (!element) return;
    const update = () =>
      setEdges({
        left: element.scrollLeft > 4,
        right: element.scrollLeft + element.clientWidth < element.scrollWidth - 4,
      });
    update();
    element.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      element.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [recipes]);
  const move = (direction: number) => {
    const element = strip.current;
    if (element)
      element.scrollBy({
        left: direction * element.clientWidth * 0.8,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
  };
  if (!feature) return null;
  return (
    <>
      <div className="magazine-quick-nav">
        <span>
          <UtensilsCrossed size={14} /> NA COZINHA HOJE
        </span>
        <div>
          {cards.slice(0, 3).map((card) => (
            <a href={card.href} key={card.href}>
              {card.title}
              <ArrowUpRight size={12} />
            </a>
          ))}
        </div>
        <details>
          <summary>
            Escolha uma receita <ArrowDown size={12} />
          </summary>
          <div>
            {cards.map((card) => (
              <a href={card.href} key={card.href}>
                {card.title}
                <ArrowUpRight size={13} />
              </a>
            ))}
          </div>
        </details>
      </div>
      <section
        className="magazine-opening"
        data-single={sideStories.length === 0}
        aria-label="Capa e destaques gastronômicos"
      >
        <article className="magazine-cover">
          <a
            className="magazine-cover-image"
            href={feature.href}
            aria-label={"Ver receita: " + feature.title}
          >
            <img
              src={feature.image}
              alt={feature.alt}
              width={1536}
              height={1024}
              loading="eager"
              fetchPriority="high"
            />
            <span>{feature.demonstration ? "RECEITA DE APRESENTAÇÃO" : "DO CADERNO BASE"}</span>
          </a>
          <div className="magazine-cover-copy">
            <div className="magazine-cover-eyebrow">
              <span>{feature.label}</span>
              <span>
                <Clock3 size={13} />
                {feature.time}
              </span>
            </div>
            <h1 aria-live="polite" aria-atomic="true">
              <a href={feature.href}>{feature.title}</a>
            </h1>
            <p>{feature.description}</p>
            <div className="magazine-cover-bottom">
              <a href={feature.href}>
                Abrir a receita <ArrowUpRight size={16} />
              </a>
              <div className="magazine-cover-controls" aria-label="Navegar pelos destaques">
                <button
                  type="button"
                  aria-label="Receita anterior em destaque"
                  disabled={cards.length < 2}
                  onClick={() => setActive((value) => (value + cards.length - 1) % cards.length)}
                >
                  <ChevronLeft size={17} />
                </button>
                <span>
                  {(active % cards.length) + 1} / {cards.length}
                </span>
                <button
                  type="button"
                  aria-label="Próxima receita em destaque"
                  disabled={cards.length < 2}
                  onClick={() => setActive((value) => (value + 1) % cards.length)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </div>
        </article>
        <aside className="magazine-side-stories" aria-label="Também nesta edição">
          {sideStories.map((story) => (
            <a className="magazine-side-story" key={story.href} href={story.href}>
              <img src={story.image} alt={story.alt} width={720} height={405} />
              <div>
                <span>
                  {story.demonstration ? "APRESENTAÇÃO · " : ""}
                  {story.label}
                </span>
                <h2>{story.title}</h2>
                <small>
                  {story.time}
                  <ArrowUpRight size={16} />
                </small>
              </div>
            </a>
          ))}
        </aside>
      </section>
      <section className="magazine-recipe-section" aria-label="Receitas para explorar">
        <header>
          <div>
            <p>ABRA O APETITE</p>
            <h2>Uma receita, um novo mundo.</h2>
          </div>
          <div className="magazine-strip-controls">
            <button
              type="button"
              aria-label="Receitas anteriores na faixa"
              disabled={!edges.left}
              onClick={() => move(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Mais receitas na faixa"
              disabled={!edges.right}
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </header>
        <div
          className="magazine-recipe-strip"
          ref={strip}
          tabIndex={0}
          aria-label="Faixa de receitas, deslize para explorar"
        >
          {cards.map((card) => (
            <a className="magazine-recipe-tile" href={card.href} key={card.href}>
              <div>
                <img src={card.image} alt={card.alt} width={480} height={320} loading="lazy" />
                <span>
                  <ArrowUpRight size={16} />
                </span>
              </div>
              <small>
                {card.demonstration ? "APRESENTAÇÃO" : card.label} · {card.time}
              </small>
              <h3>{card.title}</h3>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
