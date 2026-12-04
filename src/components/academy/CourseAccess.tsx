import { Link } from "@tanstack/react-router";

export function CourseAccess({ premium }: { premium: boolean }) {
  return (
    <section
      className="mt-8 border border-border bg-cream p-6"
      aria-label="Como acessar este curso"
    >
      <p className="eyebrow text-terracotta-strong">Academia BASE</p>
      <h2 className="mt-3 text-3xl">
        {premium ? "Este curso faz parte do Clube BASE." : "Conheça o conteúdo disponível."}
      </h2>
      <p className="mt-4 max-w-2xl leading-relaxed">
        {premium
          ? "A assinatura do Clube dá acesso aos cursos premium publicados. Entre ou crie sua conta, confira o plano e conclua o pagamento. O acesso é liberado após a confirmação do Mercado Pago."
          : "A apresentação deste curso é gratuita. Veja abaixo as aulas publicadas."}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-5">
        {premium && (
          <Link to="/clube" className="editorial-button">
            Assinar o Clube e acessar este curso
          </Link>
        )}
        <a href="#aulas-do-curso" className="text-link">
          Ver aulas disponíveis
        </a>
        <Link to="/conta" className="text-link">
          Meu espaço
        </Link>
      </div>
    </section>
  );
}
