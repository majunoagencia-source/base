import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { publicEditorialClient } from "@/lib/editorial";
const verificationSchema = z.object({
  id: z.uuid(),
  course_title: z.string(),
  student_name: z.string().nullable(),
  issuer: z.string(),
  hours: z.number(),
  issued_at: z.string(),
  revoked: z.boolean(),
});
export const Route = createFileRoute("/verificar/$id")({
  loader: async ({ params }) => {
    if (!z.uuid().safeParse(params.id).success) return null;
    const result = await publicEditorialClient().rpc("verify_course_certificate", {
      p_id: params.id,
    });
    if (result.error) throw new Error("Verificação temporariamente indisponível.");
    return verificationSchema.nullable().parse(result.data);
  },
  head: () => ({
    meta: [{ title: "Verificar certificado — BASE" }, { name: "robots", content: "noindex" }],
  }),
  component: VerificationPage,
});
function VerificationPage() {
  const certificate = Route.useLoaderData();
  return (
    <main className="editorial-wrap section-space">
      <section className="academy-verification">
        {certificate && !certificate.revoked ? (
          <ShieldCheck size={45} />
        ) : (
          <ShieldAlert size={45} />
        )}
        <p>ACADEMIA BASE · VERIFICAÇÃO</p>
        <h1>
          {!certificate
            ? "Certificado não encontrado"
            : certificate.revoked
              ? "Certificado revogado"
              : "Certificado válido"}
        </h1>
        {certificate ? (
          <dl>
            <dt>Curso livre</dt>
            <dd>{certificate.course_title}</dd>
            <dt>Participante</dt>
            <dd>{certificate.student_name ?? "Nome reservado pelo participante"}</dd>
            <dt>Emissor</dt>
            <dd>{certificate.issuer}</dd>
            <dt>Carga horária</dt>
            <dd>{certificate.hours} horas</dd>
            <dt>Emissão</dt>
            <dd>
              {new Date(certificate.issued_at).toLocaleDateString("pt-BR", {
                timeZone: "America/Sao_Paulo",
              })}
            </dd>
            <dt>Código</dt>
            <dd className="break-all">{certificate.id}</dd>
          </dl>
        ) : (
          <p>Confira o código ou o link presente no documento.</p>
        )}
        <Link to="/academia" className="editorial-button mt-8">
          Conhecer a Academia BASE
        </Link>
      </section>
    </main>
  );
}
