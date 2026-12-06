import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Pause,
  Play,
  ShoppingBag,
  Star,
  Users,
} from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { RecipeLibrary } from "@/components/base-recipe-library";
import type { Article, Recipe } from "@/content/types";
import { articles as demoArticles } from "@/content/articles";
import { safePortalImage, safePortalLink } from "@/lib/portal";
import type { Showcase, defaultPortalSettings } from "@/lib/portal";
import "./portal.css";
export function PortalRail({
  title,
  label,
  href,
  children,
}: {
  title: string;
  label: string;
  href?: string;
  children: ReactNode[];
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const measure = () =>
      setEdges({
        left: node.scrollLeft > 4,
        right: node.scrollLeft + node.clientWidth < node.scrollWidth - 4,
      });
    measure();
    node.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    return () => {
      node.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [children.length]);
  return (
    <section className="portal-section">
      <header className="portal-section-heading">
        <div>
          <p className="portal-eyebrow">{label}</p>
          <h2>{title}</h2>
        </div>
        <div className="portal-rail-actions">
          {href && (
            <a href={href}>
              Explorar <ArrowUpRight size={16} />
            </a>
          )}
          <button
            aria-label={"Voltar em " + label}
            disabled={!edges.left}
            onClick={() =>
              rail.current?.scrollBy({ left: -rail.current.clientWidth * 0.8, behavior: "smooth" })
            }
          >
            <ArrowLeft size={19} />
          </button>
          <button
            aria-label={"Avançar em " + label}
            disabled={!edges.right}
            onClick={() =>
              rail.current?.scrollBy({ left: rail.current.clientWidth * 0.8, behavior: "smooth" })
            }
          >
            <ArrowRight size={19} />
          </button>
        </div>
      </header>
      <div
        className="portal-rail"
        data-count={children.length}
        ref={rail}
        tabIndex={0}
        role="region"
        aria-label={label}
      >
        {children}
      </div>
    </section>
  );
}
export function ShowcaseCard({ item }: { item: Showcase }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const affiliate = item.kind === "product";
  const href = safePortalLink(item.href, affiliate);
  const isProfile = item.kind === "professional";
  const content = (
    <>
      <div className="portal-card-photo">
        <img
          src={safePortalImage(item.image)}
          alt={item.title}
          loading="lazy"
          width="640"
          height="440"
        />
        {item.demonstration && <span>Demonstração</span>}
      </div>
      <div className="portal-card-copy">
        <p className="portal-eyebrow">
          {item.subtitle || (affiliate ? "Seleção BASE" : "Academia BASE")}
        </p>
        <h3>{item.title}</h3>
        <p className="portal-card-description">{item.description}</p>
        {item.kind === "course" && (
          <>
            <div className="portal-card-meta">
              <span>
                <Clock3 size={14} />
                {item.hours} h{item.demonstration ? " ilustrativas" : ""}
              </span>
              <span>
                <Star size={14} />
                Sem avaliações
              </span>
            </div>
            <p className="portal-card-price">
              {item.price_cents
                ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    item.price_cents / 100,
                  )
                : "Valor a definir"}
              <small>{item.demonstration ? " valor ilustrativo" : " preço de referência"}</small>
            </p>
          </>
        )}
        {item.location && <p className="portal-card-meta">{item.location}</p>}
        <span className="portal-card-action">
          {isProfile
            ? "Conhecer perfil"
            : affiliate
              ? href && !item.demonstration
                ? "Ver na loja parceira"
                : "Conhecer a seleção"
              : "Conhecer o curso"}{" "}
          <ArrowUpRight size={16} />
        </span>
      </div>
    </>
  );
  return (
    <article className={"portal-card portal-card-" + item.kind}>
      {isProfile ? (
        <a href={"/profissionais/" + item.slug}>{content}</a>
      ) : href && (!affiliate || !item.demonstration) ? (
        <a
          href={href}
          {...(affiliate ? { target: "_blank", rel: "sponsored noopener noreferrer" } : {})}
        >
          {content}
        </a>
      ) : (
        <button
          type="button"
          className="portal-card-button"
          onClick={() => dialog.current?.showModal()}
        >
          {content}
        </button>
      )}
      {affiliate && (
        <p className="portal-affiliate-note">
          {item.demonstration
            ? "Produto ilustrativo · sem oferta cadastrada"
            : "Link de afiliado · compra na loja parceira"}
        </p>
      )}
      <dialog ref={dialog} className="portal-preview">
        <button
          type="button"
          className="portal-preview-close"
          aria-label="Fechar prévia"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        <p className="portal-eyebrow">
          {item.demonstration ? "PRÉVIA DEMONSTRATIVA" : "SELEÇÃO BASE"}
        </p>
        <h2>{item.title}</h2>
        <img src={safePortalImage(item.image)} alt="" width="640" height="360" />
        <p>{item.description}</p>
        <p>
          {item.demonstration
            ? item.kind === "product"
              ? "Produto demonstrativo da curadoria. Ainda não há uma oferta ou link de loja disponível para este item."
              : "Este card apresenta o futuro catálogo. Não é uma oferta disponível para compra; carga horária e valor são ilustrativos. Nenhuma avaliação foi inventada."
            : "O responsável ainda não cadastrou um destino para este item."}
        </p>
        <a className="portal-button" href={affiliate ? "/selecao" : "/academia"}>
          Ver {affiliate ? "seleção" : "cursos publicados"} <ArrowUpRight size={16} />
        </a>
      </dialog>
    </article>
  );
}
function Hero({ slides, autoplay }: { slides: Showcase[]; autoplay: boolean }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (
      !autoplay ||
      paused ||
      hover ||
      slides.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") setActive((n) => (n + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [autoplay, paused, hover, slides.length]);
  const slide = slides[active % Math.max(1, slides.length)];
  if (!slide) return null;
  return (
    <section
      className="portal-hero"
      aria-roledescription="carrossel"
      aria-label="Destaques da BASE"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocusCapture={() => setHover(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHover(false);
      }}
    >
      <div className="portal-hero-copy">
        <p className="portal-eyebrow">{slide.subtitle}</p>
        <h1>{slide.title}</h1>
        <p>{slide.description}</p>
        <a
          className="portal-button portal-button-dark"
          href={safePortalLink(slide.href) ?? "/secao/receitas"}
        >
          Vem descobrir <ArrowUpRight size={18} />
        </a>
        <div className="portal-hero-controls">
          <button
            aria-label="Destaque anterior"
            onClick={() => setActive((n) => (n - 1 + slides.length) % slides.length)}
          >
            <ArrowLeft size={19} />
          </button>
          <span>
            {String(active + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
          <button
            aria-label="Próximo destaque"
            onClick={() => setActive((n) => (n + 1) % slides.length)}
          >
            <ArrowRight size={19} />
          </button>
          {autoplay && (
            <button
              aria-label={paused ? "Retomar slides" : "Pausar slides"}
              aria-pressed={paused}
              onClick={() => setPaused((v) => !v)}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          )}
        </div>
      </div>
      <div className="portal-hero-photo">
        <img
          key={slide.image}
          src={safePortalImage(slide.image)}
          alt={slide.title}
          width="1200"
          height="900"
          fetchPriority="high"
        />
        <span className="portal-photo-stamp">
          Cozinha viva.
          <br />
          Cabeça curiosa.
        </span>
        {slide.demonstration && <small>Edição de apresentação · imagem ilustrativa</small>}
      </div>
    </section>
  );
}
export function PortalHome({
  items,
  settings,
  recipes,
  articles,
  unavailable,
}: {
  items: Showcase[];
  settings: typeof defaultPortalSettings;
  recipes: Recipe[];
  articles: Article[];
  unavailable: boolean;
}) {
  const courses = items.filter((i) => i.kind === "course"),
    products = items.filter((i) => i.kind === "product"),
    people = items.filter((i) => i.kind === "professional");
  const stories = articles.length ? articles : demoArticles;
  const slides = items.filter((i) => i.kind === "slide");
  return (
    <div className="portal-v2" data-tone={settings.tone}>
      <Header />
      <main id="portal-main" className="portal-wrap">
        <div className="portal-welcome">
          <div>
            <span className="portal-eyebrow">PARA QUEM AMA A COZINHA E TUDO QUE VEM COM ELA</span>
            <h2>{settings.headline}</h2>
          </div>
          <p>{settings.intro}</p>
        </div>
        {unavailable && (
          <p role="status" className="portal-notice">
            A curadoria está temporariamente indisponível. Receitas e revista continuam abaixo.
          </p>
        )}
        <Hero slides={slides} autoplay={settings.autoplay} />
        <nav className="portal-topic-pills" aria-label="Explore por assunto">
          {[
            ["Receitas", "/secao/receitas"],
            ["Aprenda algo novo", "/academia"],
            ["Histórias à mesa", "/secao/historia"],
            ["Chefs & cozinheiros", "/profissionais"],
            ["Achados da cozinha", "/selecao"],
            ["Ciência no prato", "/secao/ciencia"],
          ].map(([label, href]) => (
            <a key={href} href={href}>
              {label} <ArrowUpRight size={14} />
            </a>
          ))}
        </nav>
        {settings.show_courses && courses.length > 0 && (
          <div className="portal-band portal-band-yellow">
            <PortalRail title={settings.courses_title} label="ACADEMIA BASE" href="/academia">
              {courses.map((item) => (
                <ShowcaseCard key={item.id} item={item} />
              ))}
            </PortalRail>
            <p className="portal-footnote">
              Uma prévia do catálogo que queremos construir. Cards demonstrativos identificados;
              consulte os cursos efetivamente publicados na Academia.
            </p>
          </div>
        )}
        {settings.show_recipes && (
          <PortalRail title={settings.recipes_title} label="BORA COZINHAR" href="/secao/receitas">
            {recipes.map((recipe) => (
              <article className="portal-card portal-recipe" key={recipe.slug}>
                <a href={"/receitas/" + recipe.slug}>
                  <div className="portal-card-photo">
                    <img
                      src={recipe.image.src}
                      alt={recipe.image.alt}
                      width="640"
                      height="440"
                      loading="lazy"
                    />
                    {recipe.demonstration && <span>Receita demonstrativa</span>}
                  </div>
                  <div className="portal-card-copy">
                    <p className="portal-eyebrow">{recipe.origin}</p>
                    <h3>{recipe.title}</h3>
                    <p className="portal-card-description">{recipe.dek}</p>
                    <div className="portal-card-meta">
                      <Clock3 size={15} />
                      {recipe.prepMinutes + recipe.cookMinutes + (recipe.restMinutes ?? 0)} min{" "}
                      <span>· {recipe.baseServings} porções</span>
                    </div>
                    <span className="portal-card-action">
                      Ver receita <ArrowUpRight size={16} />
                    </span>
                  </div>
                </a>
              </article>
            ))}
          </PortalRail>
        )}
        <section className="portal-editorial">
          <div className="portal-editorial-intro">
            <p className="portal-eyebrow">ALIMENTE SUA CURIOSIDADE</p>
            <h2>Tem muita história por trás de um prato.</h2>
            <p>Gente, cultura e ciência. Para quem quer entender a cozinha, não apenas cozinhar.</p>
            <a href="/secao/historia" className="portal-button">
              Abrir a revista <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="portal-editorial-grid">
            {stories.slice(0, 4).map((article) => (
              <a href={"/artigos/" + article.slug} key={article.slug}>
                <img
                  src={article.image.src}
                  alt={article.image.alt}
                  loading="lazy"
                  width="640"
                  height="440"
                />
                <div>
                  <p className="portal-eyebrow">
                    {article.kicker}
                    {!articles.length ? " · apresentação" : ""}
                  </p>
                  <h3>{article.title}</h3>
                  <small>
                    {article.readingMinutes} min de leitura <ArrowUpRight size={14} />
                  </small>
                </div>
              </a>
            ))}
          </div>
        </section>
        {settings.show_professionals && people.length > 0 && (
          <div className="portal-band portal-band-peach">
            <PortalRail
              title="Quem tempera a nossa comunidade."
              label="CHEFS & COZINHEIROS"
              href="/profissionais"
            >
              {people.map((item) => (
                <ShowcaseCard item={item} key={item.id} />
              ))}
            </PortalRail>
          </div>
        )}
        {settings.show_shop && products.length > 0 && (
          <PortalRail
            title={settings.shop_title}
            label="SELEÇÃO BASE · ACHADOS PARA A COZINHA"
            href="/selecao"
          >
            {products.map((item) => (
              <ShowcaseCard item={item} key={item.id} />
            ))}
          </PortalRail>
        )}
        <section className="portal-club">
          <div>
            <span className="portal-eyebrow">UM LUGAR PARA SUA CURIOSIDADE</span>
            <h2>Faça parte da próxima conversa.</h2>
            <p>
              Conheça o Clube BASE e os conteúdos premium publicados. O sabor fica ainda melhor
              quando a gente compartilha conhecimento.
            </p>
            <a href="/clube" className="portal-button">
              Conhecer o Clube BASE <ArrowUpRight size={17} />
            </a>
          </div>
          <div className="portal-club-mark">
            BASE
            <span>
              Gente que gosta
              <br />
              de aprender com gosto.
            </span>
            <Users size={32} />
          </div>
        </section>
        <details className="portal-notebook">
          <summary>Meu caderno inicial de receitas · abrir preparações demonstrativas</summary>
          <RecipeLibrary />
        </details>
        <div className="portal-shortcuts">
          <a href="/dicionario">
            Dicionário gastronômico <ArrowUpRight size={20} />
          </a>
          <a href="/ferramentas">
            Ferramentas de cozinha <ArrowUpRight size={20} />
          </a>
          <a href="/biblioteca">
            Biblioteca BASE <ArrowUpRight size={20} />
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
}
