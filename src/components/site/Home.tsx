import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { homeFeed } from "@/lib/home-feed";
import { normalize } from "@/lib/search";
import { images } from "@/content/images";
import { terms as demoTerms } from "@/content/dictionary";
import { recipes as demoRecipes } from "@/content/recipes";
import type { Article, ImageRef, Recipe, DictionaryTerm } from "@/content/types";
import heroPhoto from "@/assets/capa-conhecimento.jpg";
import booksPhoto from "@/assets/biblioteca-editorial.jpg";
import utensilsPhoto from "@/assets/utensilios-editorial.jpg";

function Photo({ image, eager = false }: { image: ImageRef; eager?: boolean }) {
  return (
    <img
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
    />
  );
}
function Story({ article }: { article: Article }) {
  return (
    <article className="home-story">
      <Link to="/artigos/$slug" params={{ slug: article.slug }}>
        <div className="home-story-photo">
          <Photo image={article.image} />
        </div>
        <p className="home-kicker">{article.kicker}</p>
        <h3>{article.title}</h3>
        <p className="home-story-dek">{article.dek}</p>
        <p className="home-meta">
          <Clock3 size={14} aria-hidden /> {article.readingMinutes} min · {article.author}
        </p>
      </Link>
    </article>
  );
}
const categories = [
  { id: "all", label: "Todas" },
  { id: "historia", label: "História" },
  { id: "tecnicas", label: "Técnicas" },
  { id: "ciencia", label: "Ciência" },
  { id: "colunas", label: "Colunas" },
];
export function Home({
  articles: published = [],
  featured = [],
  unavailable = false,
  culinary = {
    recipes: demoRecipes.map((r) => ({ ...r, demonstration: true })),
    terms: demoTerms.map((t) => ({ ...t, demonstration: true })),
    unavailable: false,
  },
  resources = { courses: null, library: null },
}: {
  articles?: Array<Article>;
  featured?: Array<Article>;
  unavailable?: boolean;
  culinary?:
    { recipes: Array<Recipe>; terms: Array<DictionaryTerm>; unavailable: boolean } | undefined;
  resources?: { courses: number | null; library: number | null };
}) {
  const { demo, cover, latest, history, science, table, column } = homeFeed(published, featured);
  const [slide, setSlide] = useState(0);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const slides = [cover, ...latest].slice(0, 4);
  const activeSlide = slide % slides.length;
  const current = slides[activeSlide] ?? cover;
  const introduction = demo && activeSlide === 0;
  const filtered = latest.filter((a) => category === "all" || a.section === category);
  const recipe = culinary.recipes[0];
  const dictionary = culinary.terms
    .filter((t) => normalize(t.term + " " + t.short).includes(normalize(query)))
    .slice(0, 9);
  const picture = introduction
    ? {
        src: heroPhoto,
        width: 1536,
        height: 1024,
        alt: "Mãos de um cozinheiro finalizando um prato com ervas em uma cozinha de luz natural",
      }
    : current.image;
  return (
    <main id="conteudo" className="home-magazine">
      {(unavailable || culinary.unavailable) && (
        <p role="status" className="editorial-wrap home-service-note">
          Conteúdo ao vivo temporariamente indisponível. Você está vendo a edição de apresentação.
        </p>
      )}
      <div className="editorial-wrap">
        <section
          className="home-cover"
          aria-label="Destaques da revista"
          aria-roledescription="carrossel"
        >
          <div className="home-cover-photo" key={picture.src}>
            <Photo image={picture} eager />
            <span className="home-photo-caption">A cozinha, vista de perto.</span>
          </div>
          <div
            className={"home-cover-copy" + (introduction ? "" : " home-cover-article")}
            key={current.slug + String(introduction)}
          >
            <p className="home-kicker">
              {introduction ? "Gastronomia · Ciência · Cultura" : current.kicker}
            </p>
            <h1>
              {introduction ? (
                <>
                  O sabor começa no <em>conhecimento.</em>
                </>
              ) : (
                current.title
              )}
            </h1>
            <p className="home-cover-dek">
              {introduction
                ? "Da ciência por trás dos ingredientes às histórias que moldaram nossa cozinha. Um novo olhar sobre a gastronomia."
                : current.dek}
            </p>
            {introduction ? (
              <a href="#revista" className="home-button home-button-gold">
                Explore a revista
              </a>
            ) : (
              <Link
                to="/artigos/$slug"
                params={{ slug: current.slug }}
                className="home-button home-button-gold"
              >
                Ler a matéria
              </Link>
            )}
            <div className="home-cover-bottom">
              <span>{demo ? "Edição de apresentação" : current.author}</span>
              {slides.length > 1 && (
                <div className="home-carousel-controls">
                  <button
                    type="button"
                    aria-label="Destaque anterior"
                    onClick={() => {
                      setSlide((value) => (value - 1 + slides.length) % slides.length);
                    }}
                  >
                    <ChevronLeft size={18} aria-hidden />
                  </button>
                  <span className="home-carousel-dots">
                    {slides.map((a, index) => (
                      <button
                        key={a.slug}
                        type="button"
                        aria-label={
                          "Ir para destaque: " +
                          (demo && index === 0 ? "O sabor começa no conhecimento" : a.title)
                        }
                        aria-pressed={activeSlide === index}
                        onClick={() => {
                          setSlide(index);
                        }}
                      />
                    ))}
                  </span>
                  <button
                    type="button"
                    aria-label="Próximo destaque"
                    onClick={() => {
                      setSlide((value) => (value + 1) % slides.length);
                    }}
                  >
                    <ChevronRight size={18} aria-hidden />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
        <div className="home-edition-line">
          <span>Para quem quer entender a cozinha, não apenas cozinhar.</span>
          <span>{demo ? "Brasil · Edição de apresentação" : "Brasil · Revista BASE"}</span>
        </div>
        <nav className="home-topics" aria-label="Explore a homepage">
          <span>Seu próximo ingrediente:</span>
          {latest.length > 0 ? (
            <a href="#revista">Uma boa leitura</a>
          ) : (
            <Link to="/busca" search={{ q: "" }}>
              Uma boa leitura
            </Link>
          )}
          <a href="#receitas">Uma nova técnica</a>
          <a href="#dicionario-home">Uma descoberta</a>
          <a href="#universo-base">Mais conhecimento</a>
        </nav>
        {latest.length > 0 && (
          <section id="revista" className="home-section" aria-labelledby="revista-title">
            <div className="home-section-heading">
              <div>
                <p className="home-kicker">O que alimenta a curiosidade</p>
                <h2 id="revista-title">
                  Para ler <em>sem pressa.</em>
                </h2>
              </div>
              <Link to="/busca" search={{ q: "" }} className="home-text-link">
                Todas as publicações
              </Link>
            </div>
            <div className="home-filters" role="group" aria-label="Filtrar publicações por assunto">
              {categories.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  aria-pressed={category === c.id}
                  onClick={() => {
                    setCategory(c.id);
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="home-stories" aria-live="polite">
              {filtered.map((article) => (
                <Story key={article.slug} article={article} />
              ))}
            </div>
            {filtered.length === 0 && (
              <p className="home-empty" role="status">
                Ainda não há matérias deste assunto nesta seleção. Explore outra categoria.
              </p>
            )}
          </section>
        )}
        {recipe && (
          <section id="receitas" className="home-recipe-feature" aria-labelledby="receita-title">
            <Link to="/receitas/$slug" params={{ slug: recipe.slug }} className="home-recipe-photo">
              <Photo image={recipe.image} />
            </Link>
            <div className="home-recipe-copy">
              <p className="home-kicker">Da teoria à bancada · {recipe.origin}</p>
              <h2 id="receita-title">
                {recipe.demonstration ? (
                  <>
                    Pequeno no tamanho.
                    <br />
                    <em>Imenso na história.</em>
                  </>
                ) : (
                  recipe.title
                )}
              </h2>
              <p>{recipe.dek}</p>
              <div className="home-recipe-facts">
                <span>
                  <Clock3 size={16} aria-hidden />
                  {recipe.prepMinutes + recipe.cookMinutes + (recipe.restMinutes ?? 0)} minutos
                </span>
                <span>{recipe.baseServings} porções ajustáveis</span>
              </div>
              <Link to="/receitas/$slug" params={{ slug: recipe.slug }} className="home-button">
                Cozinhar com a BASE
              </Link>
              <p className="home-disclosure">
                {recipe.demonstration
                  ? "Receita demonstrativa · contém leite e ovos."
                  : "Receita de " + recipe.author}
              </p>
            </div>
          </section>
        )}
        {(history || column) && (
          <section className="home-section" aria-labelledby="cultura-title">
            <div className="home-section-heading">
              <div>
                <p className="home-kicker">Território, gente e memória</p>
                <h2 id="cultura-title">
                  Comida também é <em>cultura.</em>
                </h2>
              </div>
            </div>
            <div className="home-culture-grid">
              {[history, column]
                .filter((a): a is Article => !!a)
                .map((article) => (
                  <Story key={article.slug} article={article} />
                ))}
            </div>
          </section>
        )}
      </div>
      {science && (
        <section className="home-science-band" aria-labelledby="ciencia-title">
          <div className="editorial-wrap home-science-layout">
            <div className="home-science-copy">
              <p className="home-kicker">Por dentro do sabor · Ciência dos alimentos</p>
              <h2 id="ciencia-title">{science.title}</h2>
              <p>{science.dek}</p>
              <Link
                to="/artigos/$slug"
                params={{ slug: science.slug }}
                className="home-button home-button-gold"
              >
                Entenda o porquê
              </Link>
            </div>
            <div className="home-science-photo">
              <Photo image={science.image} />
            </div>
          </div>
        </section>
      )}
      <div className="editorial-wrap">
        <section
          id="dicionario-home"
          className="home-section home-dictionary"
          aria-labelledby="dicionario-title"
        >
          <div className="home-section-heading">
            <div>
              <p className="home-kicker">Cada palavra, uma descoberta</p>
              <h2 id="dicionario-title">
                O dicionário de quem <em>cozinha.</em>
              </h2>
            </div>
            <Link to="/dicionario" className="home-text-link">
              Todos os verbetes
            </Link>
          </div>
          <label className="home-dictionary-search">
            <Search size={18} aria-hidden />
            <span className="sr-only">Pesquisar no dicionário da homepage</span>
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
              }}
              placeholder="Qual palavra vamos descobrir hoje?"
            />
          </label>
          <div className="home-dictionary-grid">
            {dictionary.map((term) => (
              <details key={term.slug}>
                <summary>{term.term}</summary>
                <p>{term.short}</p>
                <Link to="/dicionario/$slug" params={{ slug: term.slug }}>
                  Ler o verbete completo
                </Link>
              </details>
            ))}
          </div>
          {dictionary.length === 0 && (
            <p className="home-empty" role="status">
              Nenhum termo encontrado. Tente outra palavra.
            </p>
          )}
          <p className="home-disclosure">
            {culinary.terms.some((t) => t.demonstration)
              ? "Verbetes da edição de apresentação."
              : "Verbetes publicados pela equipe editorial BASE."}
          </p>
        </section>
        {table && (
          <section className="home-conversation" aria-labelledby="conversa-title">
            <div className="home-conversation-photo">
              <Photo image={table.image} />
            </div>
            <div>
              <p className="home-kicker">Conversas à Mesa{demo ? " · Série em preparação" : ""}</p>
              <h2 id="conversa-title">
                A cozinha começa com <em>quem a faz.</em>
              </h2>
              <p>{table.dek}</p>
              <Link to="/artigos/$slug" params={{ slug: table.slug }} className="home-text-link">
                {demo ? "Conheça a proposta da série" : "Ler a matéria"}
              </Link>
            </div>
          </section>
        )}
        <section id="universo-base" className="home-academy" aria-labelledby="universo-title">
          <div className="home-section-heading">
            <div>
              <p className="home-kicker">Aprendizado que atravessa a cozinha</p>
              <h2 id="universo-title">
                Conhecimento para <em>ir além.</em>
              </h2>
            </div>
            <BookOpen size={30} strokeWidth={1} aria-hidden />
          </div>
          <p className="home-academy-intro">
            Um lugar para estudar, consultar e transformar conhecimento em prática.
          </p>
          <div className="home-resource-grid">
            <Link to="/academia">
              <div className="home-resource-photo">
                <Photo image={images.faca} />
              </div>
              <span className="home-kicker">Academia BASE</span>
              <h3>O começo de uma boa base.</h3>
              <p>Cursos organizados por módulos e aulas.</p>
              <span className="home-resource-status">
                {resources.courses === null
                  ? "Consultar catálogo"
                  : resources.courses === 0
                    ? "Catálogo em preparação"
                    : resources.courses === 1
                      ? "1 curso publicado"
                      : resources.courses + " cursos publicados"}
              </span>
            </Link>
            <Link to="/biblioteca">
              <div className="home-resource-photo">
                <img
                  src={booksPhoto}
                  alt="Livros de estudo empilhados sobre uma mesa"
                  loading="lazy"
                  width={416}
                  height={233}
                />
              </div>
              <span className="home-kicker">Biblioteca BASE</span>
              <h3>Repertório que fica.</h3>
              <p>Materiais próprios e autorizados para consultar.</p>
              <span className="home-resource-status">
                {resources.library === null
                  ? "Consultar acervo"
                  : resources.library === 0
                    ? "Acervo em preparação"
                    : resources.library === 1
                      ? "1 material publicado"
                      : resources.library + " materiais publicados"}
              </span>
            </Link>
            <Link to="/ferramentas">
              <div className="home-resource-photo">
                <img
                  src={utensilsPhoto}
                  alt="Utensílios de madeira para a cozinha"
                  loading="lazy"
                  width={416}
                  height={233}
                />
              </div>
              <span className="home-kicker">Ferramentas BASE</span>
              <h3>Precisão na bancada.</h3>
              <p>Hidratação, custos, rendimento e medidas.</p>
              <span className="home-resource-status home-resource-available">
                <SlidersHorizontal size={14} aria-hidden />
                Explorar calculadoras
              </span>
            </Link>
          </div>
        </section>
        <section className="home-club" aria-labelledby="clube-title">
          <p className="home-kicker">Seu repertório merece um lugar</p>
          <h2 id="clube-title">
            Guarde o que desperta
            <br />a sua <em>curiosidade.</em>
          </h2>
          <p>
            Salve leituras, organize coleções e monte seu caderno de receitas na sua conta BASE.
          </p>
          <div className="home-club-actions">
            <Link to="/conta" className="home-button">
              Meu caderno BASE
            </Link>
            <Link to="/clube" className="home-text-link">
              Conheça o Clube BASE
            </Link>
          </div>
          <p className="home-disclosure">
            Favoritos e coleções disponíveis com login. Assinaturas pagas ainda não abertas.
          </p>
        </section>
      </div>
    </main>
  );
}
