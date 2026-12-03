import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { ArrowUpRight, BookOpen, Menu, Search, UserRound } from "lucide-react";
import "./base-home.css";
import { PublishedArticles } from "../components/base-published-articles";
import { publishedArticles } from "@/lib/editorial";
import { RecipeLibrary } from "../components/base-recipe-library";

export const Route = createFileRoute("/")({
  loader: publishedArticles,
  head: () => ({
    meta: [
      { title: "BASE — Portal Gastronômico" },
      {
        name: "description",
        content:
          "Gastronomia, ciência, cultura e técnicas culinárias. O sabor começa no conhecimento.",
      },
      { property: "og:title", content: "BASE — Portal Gastronômico" },
      {
        property: "og:description",
        content: "Para quem quer entender a cozinha, não apenas cozinhar.",
      },
    ],
  }),
  component: Index,
});

const navigation = [
  ["Início", "inicio"],
  ["Receitas", "receitas"],
  ["História", "historia"],
  ["Técnicas", "tecnicas"],
  ["Ciência", "ciencia"],
  ["Dicionário", "dicionario"],
  ["Chefs", "chefs"],
  ["Academia", "academia"],
  ["Seleção", "selecao"],
];

const articles = [
  {
    image: "emulsion",
    category: "Técnicas · 6 min",
    id: "tecnicas",
    title: "Emulsões: quando água e gordura se encontram",
    intro: "O que existe por trás de uma maionese bem feita?",
    body: "Uma emulsão dispersa gotículas de um líquido em outro com o qual ele normalmente não se mistura. Emulsificantes, como a lecitina da gema, ajudam a estabilizar essa dispersão. Adicionar o óleo aos poucos e agitar favorece a formação de gotículas menores.",
  },
  {
    image: "feijoada",
    category: "História · 5 min",
    id: "historia",
    title: "As muitas histórias da feijoada",
    intro: "Comida, memória e a formação da cozinha brasileira.",
    body: "A feijoada brasileira reúne tradições culinárias distintas. Sua origem não se explica por uma única narrativa: ingredientes, técnicas e hábitos alimentares se transformaram ao longo do tempo. Conhecer essas relações ajuda a compreender a diversidade da cozinha brasileira.",
  },
  {
    image: "crust",
    category: "Ciência · 4 min",
    id: "ciencia",
    title: "O segredo da crosta dourada",
    intro: "Entenda a reação de Maillard e a construção do sabor.",
    body: "O aquecimento pode favorecer reações entre açúcares redutores e grupos amino, que produzem aromas e compostos de cor. A temperatura, a umidade e o tempo influenciam esse processo. Uma superfície relativamente seca facilita o douramento.",
  },
];

const glossary = [
  ["Al dente", "Ponto de cocção que mantém alguma firmeza à mordida."],
  ["Brunoise", "Corte de alimentos em pequenos cubos regulares."],
  ["Confit", "Cocção lenta, tradicionalmente em gordura."],
  ["Deglaçar", "Dissolver resíduos de cocção aderidos à panela com um líquido."],
  ["Emulsão", "Dispersão de um líquido em outro normalmente imiscível."],
  ["Fermentação", "Processos metabólicos que transformam compostos orgânicos."],
  ["Mise en place", "Organização prévia dos ingredientes e utensílios."],
  ["Praliné", "Preparação de frutos secos com açúcar caramelizado."],
  ["Reação de Maillard", "Reações entre açúcares redutores e grupos amino."],
];

function Photo({
  name,
  alt,
  eager = false,
}: {
  name: string;
  alt: string;
  eager?: boolean;
}): ReactNode {
  return (
    <img
      className="base-photo"
      src={"/base/" + name + ".jpg"}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      width={720}
      height={405}
    />
  );
}

function Heading({ label, title }: { label: string; title: string }): ReactNode {
  return (
    <div className="base-heading">
      <p className="base-kicker">{label}</p>
      <h2>{title}</h2>
    </div>
  );
}

function Index(): ReactNode {
  const publications = Route.useLoaderData();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [term, setTerm] = useState("");
  const found = articles.filter((a) =>
    (a.title + " " + a.category + " " + a.intro)
      .toLocaleLowerCase("pt-BR")
      .includes(search.toLocaleLowerCase("pt-BR").trim()),
  );
  const terms = glossary.filter((entry) =>
    entry.join(" ").toLocaleLowerCase("pt-BR").includes(term.toLocaleLowerCase("pt-BR").trim()),
  );
  return (
    <div className="base-portal" lang="pt-BR" id="inicio">
      <a className="base-skip" href="#conteudo">
        Ir para o conteúdo
      </a>
      <div className="base-top">
        <span>Gastronomia • Ciência • Cultura</span>
        <a href="#clube">
          Conheça o Clube BASE <ArrowUpRight size={13} />
        </a>
      </div>
      <header className="base-header">
        <button
          className="base-icon"
          type="button"
          aria-label="Menu de navegação"
          aria-expanded={menuOpen}
          onClick={() => {
            setMenuOpen(!menuOpen);
          }}
        >
          <Menu size={23} />
        </button>
        <a href="#inicio" className="base-brand" aria-label="BASE Portal Gastronômico, início">
          <span>BASE</span>
          <small>Portal Gastronômico</small>
        </a>
        <div className="base-header-actions">
          <a className="base-icon" href="#busca" aria-label="Pesquisar matérias">
            <Search size={23} />
          </a>
          <a className="base-icon" href="/conta" aria-label="Minha conta">
            <UserRound size={23} />
          </a>
        </div>
      </header>
      <nav className={menuOpen ? "base-nav base-nav-open" : "base-nav"} aria-label="Menu principal">
        {navigation.map(([label, id]) => (
          <a
            key={id}
            href={"#" + id}
            onClick={() => {
              setMenuOpen(false);
            }}
          >
            {label}
          </a>
        ))}
      </nav>
      <main className="base-main" id="conteudo">
        <section className="base-hero">
          <Photo name="cover" alt="Chef finalizando um prato com ervas frescas" eager />
          <div className="base-hero-copy">
            <p className="base-kicker">Matéria de capa · Edição 01</p>
            <h1>O sabor começa no conhecimento.</h1>
            <p>
              Da ciência por trás dos ingredientes às histórias que moldaram nossa cozinha. Um novo
              olhar sobre a gastronomia.
            </p>
            <a className="base-button base-button-gold" href="#revista">
              Explore a revista <ArrowUpRight size={17} />
            </a>
          </div>
        </section>
        <div className="base-edition">
          <span>PARA QUEM QUER ENTENDER A COZINHA, NÃO APENAS COZINHAR.</span>
          <span>EDIÇÃO DE APRESENTAÇÃO</span>
        </div>
        <PublishedArticles
          articles={publications.articles}
          unavailable={publications.unavailable}
        />
        <section className="base-section" id="revista">
          <Heading label="Revista digital" title="Na mesa, agora." />
          <div id="busca" className="base-search">
            <Search size={19} />
            <input
              aria-label="Pesquisar matérias da edição"
              placeholder="Pesquisar nesta edição..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
              }}
            />
          </div>
          <div className="base-three">
            {found.map((a) => (
              <article key={a.id} id={a.id} className="base-article">
                <Photo name={a.image} alt={a.title} />
                <p className="base-kicker">{a.category}</p>
                <h3>{a.title}</h3>
                <p>{a.intro}</p>
                <details>
                  <summary>Ler matéria</summary>
                  <p>{a.body}</p>
                </details>
              </article>
            ))}
            {found.length === 0 ? <p>Nenhuma matéria encontrada. Tente outro termo.</p> : null}
          </div>
          <p className="base-note">
            Conteúdo editorial de demonstração para a primeira edição; revisão e referências
            completas serão cadastradas no CMS.
          </p>
        </section>
        <section className="base-section" id="receitas">
          <Heading label="Cozinhe com conhecimento" title="Receitas para guardar." />
          <RecipeLibrary />
        </section>
        <section className="base-feature">
          <Photo name="feijoada" alt="Feijoada brasileira com acompanhamentos" />
          <div>
            <p className="base-kicker">História à mesa</p>
            <h2>Comida também é memória.</h2>
            <p>
              Um país inteiro de sabores, tradições e histórias. O Atlas da Gastronomia Brasileira
              nasce para valorizar esse patrimônio.
            </p>
            <a href="#historia" className="base-text-link">
              Leia sobre a feijoada <ArrowUpRight size={15} />
            </a>
          </div>
        </section>
        <section className="base-section base-dictionary" id="dicionario">
          <Heading label="Conhecimento de A a Z" title="O dicionário de quem cozinha." />
          <div className="base-search">
            <BookOpen size={19} />
            <input
              aria-label="Pesquisar termo gastronômico"
              placeholder="Ex.: emulsão, praliné..."
              value={term}
              onChange={(event) => {
                setTerm(event.target.value);
              }}
            />
          </div>
          <div className="base-glossary">
            {terms.map(([name, definition]) => (
              <details key={name}>
                <summary>{name}</summary>
                <p>{definition}</p>
              </details>
            ))}
            {terms.length === 0 ? <p>Nenhum termo encontrado.</p> : null}
          </div>
        </section>
        <section className="base-section" id="chefs">
          <Heading label="Pessoas que transformam a cozinha" title="Conversas à mesa." />
          <div className="base-two">
            <article className="base-article">
              <Photo name="chef" alt="Retrato ilustrativo de chef" />
              <h3>Histórias de quem cozinha</h3>
              <p>Entrevistas com profissionais e suas trajetórias.</p>
            </article>
            <article className="base-article">
              <Photo name="columnist" alt="Retrato ilustrativo de cozinheiro" />
              <h3>Vozes da gastronomia</h3>
              <p>Um espaço para chefs, pesquisadores e cozinheiros compartilharem conhecimento.</p>
            </article>
          </div>
          <p className="base-note">
            Imagens ilustrativas. Perfis profissionais e entrevistas serão publicados após cadastro
            e revisão.
          </p>
        </section>
        <section className="base-academy" id="academia">
          <Heading label="Aprendizado sem atalhos" title="Academia BASE." />
          <p>Cursos, biblioteca digital e conteúdos para ir além das receitas.</p>
          <div className="base-three">
            {[
              ["course", "Fundamentos da cozinha"],
              ["cake", "Quitandas & Quitutes"],
              ["science", "Ciência do sabor"],
            ].map(([image = "", title = ""]) => (
              <article className="base-article" key={image}>
                <Photo name={image} alt={title} />
                <h3>{title}</h3>
                <p className="base-note">Curso planejado · Ainda indisponível</p>
              </article>
            ))}
          </div>
          <a className="base-button base-button-gold" href="#clube">
            Conheça o Clube BASE <ArrowUpRight size={16} />
          </a>
        </section>
        <section className="base-section" id="selecao">
          <Heading label="Curadoria profissional" title="Seleção BASE." />
          <p>Utensílios e equipamentos para cozinhar melhor.</p>
          <div className="base-four">
            {[
              ["pan", "Panelas e cocção"],
              ["knife", "Facas e cortes"],
              ["books", "Livros e estudos"],
              ["utensils", "Utensílios essenciais"],
            ].map(([image = "", title = ""]) => (
              <article className="base-article" key={image}>
                <Photo name={image} alt={title} />
                <h3>{title}</h3>
              </article>
            ))}
          </div>
          <p className="base-note">
            Vitrine ilustrativa. Produtos e links de afiliados ainda não cadastrados.
          </p>
        </section>
        <section className="base-club" id="clube">
          <p className="base-kicker">Seu universo gastronômico</p>
          <h2>Clube BASE</h2>
          <p>Seu caderno de receitas, cursos e biblioteca em um só lugar.</p>
          <p>
            A conta gratuita permite organizar suas leituras e receitas. Cursos e biblioteca
            dependem de materiais publicados. Pagamentos permanecem em testes.
          </p>
          <a className="base-button" href="/conta">
            Acessar minha conta <ArrowUpRight size={17} />
          </a>
        </section>
      </main>
      <footer className="base-footer">
        <div className="base-brand">
          <span>BASE</span>
          <small>Portal Gastronômico</small>
        </div>
        <p>Para quem quer entender a cozinha, não apenas cozinhar.</p>
        <nav aria-label="Navegação de rodapé">
          {navigation.map(([label, id]) => (
            <a key={id} href={"#" + id}>
              {label}
            </a>
          ))}
        </nav>
        <nav aria-label="Recursos da plataforma">
          <a href="/conta">Minha conta</a>
          <a href="/academia">Academia</a>
          <a href="/biblioteca">Biblioteca</a>
          <a href="/ferramentas">Ferramentas</a>
          <a href="/dicionario">Dicionário completo</a>
          <a href="/secao/receitas">Catálogo de receitas</a>
          <a href="/clube">Clube BASE</a>
          <a href="/membros">Caderno da edição inicial</a>
        </nav>
        <p>
          <a href="/admin">Acesso editorial</a>
        </p>
        <small>BASE · Edição de apresentação · Fotografias ilustrativas geradas por IA.</small>
      </footer>
    </div>
  );
}
