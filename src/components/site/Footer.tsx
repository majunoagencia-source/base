import { Link } from "@tanstack/react-router";
import { sections } from "@/content/sections";

export function Footer() {
  return (
    <footer className="site-footer bg-forest text-forest-foreground">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.2fr_2fr]">
        <div>
          <p className="font-serif text-7xl font-semibold tracking-[0.09em]">BASE</p>
          <p className="eyebrow mt-2 text-gold">Portal Gastronômico</p>
          <p className="mt-6 max-w-sm font-serif text-lg italic">
            Para quem quer entender a cozinha, não apenas cozinhar.
          </p>
        </div>
        <nav aria-label="Rodapé" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <div>
            <h2 className="eyebrow text-gold">Revista</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {sections
                .filter((s) => s.status === "disponivel" && s.slug !== "dicionario")
                .map((s) => (
                  <li key={s.slug}>
                    <Link to="/secao/$slug" params={{ slug: s.slug }} className="hover:text-gold">
                      {s.name}
                    </Link>
                  </li>
                ))}
              <li>
                <Link to="/dicionario" className="hover:text-gold">
                  Dicionário
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="eyebrow text-gold">Aprender & participar</h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link to="/academia" className="hover:text-gold">
                  Academia
                </Link>
              </li>
              <li>
                <Link to="/biblioteca" className="hover:text-gold">
                  Biblioteca
                </Link>
              </li>
              <li>
                <Link to="/clube" className="hover:text-gold">
                  Clube BASE
                </Link>
              </li>
              <li className="pt-3 opacity-70">Laboratório · em preparação</li>
              <li>
                <a href="/selecao">Seleção BASE · afiliados</a>
              </li>
              <li>
                <a href="/profissionais">Chefs & cozinheiros</a>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="eyebrow text-gold">Portal</h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link to="/busca" search={{ q: "" }} className="hover:text-gold">
                  Busca
                </Link>
              </li>
              <li>
                <Link to="/ferramentas" className="hover:text-gold">
                  Ferramentas
                </Link>
              </li>
              <li>
                <Link to="/compras" search={{ r: "" }} className="hover:text-gold">
                  Lista de compras
                </Link>
              </li>
              <li>
                <Link to="/conta" className="hover:text-gold">
                  Minha conta
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="border-t border-forest-foreground/20">
        <p className="mx-auto max-w-7xl px-5 py-6 text-xs opacity-80">
          Conteúdos de apresentação são identificados nas páginas e cedem lugar às publicações da
          equipe. Imagens ilustrativas; a capa foi gerada para o portal.
        </p>
      </div>
    </footer>
  );
}
