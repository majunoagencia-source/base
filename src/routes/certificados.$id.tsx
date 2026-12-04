import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Printer, Share2, ShieldCheck } from "lucide-react";
import { certificateSchema, certificateText, whatsappShare } from "@/lib/academy";
import type { CourseCertificate } from "@/lib/academy";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
export const Route = createFileRoute("/certificados/$id")({
  head: () => ({
    meta: [{ title: "Meu certificado — Academia BASE" }, { name: "robots", content: "noindex" }],
  }),
  component: CertificateRoute,
});
function CertificatePage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const [cert, setCert] = useState<CourseCertificate | null>(null);
  const [message, setMessage] = useState("Consultando certificado…");
  const [busy, setBusy] = useState(false);
  const [background, setBackground] = useState("");
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    let active = true;
    setOrigin(window.location.origin);
    setCert(null);
    setBackground("");
    if (loading) return;
    if (!user) {
      setMessage("Entre na sua conta para consultar este certificado.");
      return;
    }
    void (async () => {
      const result = await getSupabase()
        .from("course_certificates")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (result.error || !result.data)
        throw new Error("Certificado indisponível ou acesso não autorizado.");
      const parsed = certificateSchema.parse(result.data);
      let bg = "";
      if (parsed.background_path) {
        const signed = await getSupabase()
          .storage.from("base-classroom")
          .createSignedUrl(parsed.background_path, 600);
        if (!signed.error) bg = signed.data.signedUrl;
      }
      if (active) {
        setCert(parsed);
        setBackground(bg);
        setMessage("");
      }
    })().catch((error) => {
      if (active) setMessage(error instanceof Error ? error.message : "Certificado indisponível.");
    });
    return () => {
      active = false;
    };
  }, [id, user, loading]);
  const verification = origin + "/verificar/" + id;
  return (
    <main className="editorial-wrap section-space certificate-page">
      <div className="certificate-toolbar">
        <Link to="/conta" className="text-link">
          Minha conta
        </Link>
        {cert && (
          <>
            <button
              className="editorial-button"
              type="button"
              disabled={busy || !!cert.revoked_at}
              onClick={async () => {
                setBusy(true);
                setMessage("");
                try {
                  let image: Uint8Array | undefined;
                  if (cert.background_path) {
                    const signed = await getSupabase()
                      .storage.from("base-classroom")
                      .createSignedUrl(cert.background_path, 120);
                    if (signed.error) throw new Error("Fundo do certificado indisponível.");
                    const response = await fetch(signed.data.signedUrl);
                    if (!response.ok) throw new Error("Não foi possível carregar o fundo.");
                    image = new Uint8Array(await response.arrayBuffer());
                  }
                  const { buildCertificatePdf } = await import("@/lib/certificate-pdf");
                  const bytes = await buildCertificatePdf(cert, verification, image);
                  const url = URL.createObjectURL(
                    new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
                  );
                  const anchor = document.createElement("a");
                  anchor.href = url;
                  anchor.download = "certificado-base-" + cert.id + ".pdf";
                  anchor.click();
                  setTimeout(() => URL.revokeObjectURL(url), 60000);
                } catch {
                  setMessage(
                    "Não foi possível gerar o PDF. Confira o fundo ou o texto do modelo. Você também pode usar Imprimir / salvar PDF.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Download size={16} />
              {busy ? "Gerando…" : "Baixar PDF"}
            </button>
            <button className="text-link" type="button" onClick={() => window.print()}>
              <Printer size={16} /> Imprimir / salvar PDF
            </button>
            <a
              className="text-link"
              href={whatsappShare("Verifique meu certificado da Academia BASE", verification)}
              target="_blank"
              rel="noreferrer"
            >
              <Share2 size={16} /> Compartilhar verificação
            </a>
          </>
        )}
      </div>
      <p role="status">{message}</p>
      {!user && !loading && (
        <Link to="/conta" className="editorial-button mt-5">
          Entrar na conta
        </Link>
      )}
      {cert && (
        <>
          <article
            className="base-certificate"
            data-theme={cert.theme}
            style={background ? { backgroundImage: `url("${background}")` } : undefined}
          >
            {cert.revoked_at && (
              <strong className="certificate-revoked">CERTIFICADO REVOGADO</strong>
            )}
            <div className="certificate-brand">
              BASE<small>ACADEMIA · PORTAL GASTRONÔMICO</small>
            </div>
            <p className="certificate-caption">CERTIFICADO DE CONCLUSÃO</p>
            <h1>{cert.student_name}</h1>
            <p className="certificate-declaration">{certificateText(cert)}</p>
            <div className="certificate-signature">
              <strong>{cert.issuer}</strong>
              <span>{cert.signer}</span>
              <time>{new Date(cert.issued_at).toLocaleDateString("pt-BR")}</time>
            </div>
            <div className="certificate-validation">
              <ShieldCheck size={16} />
              <span>Curso livre · Verificação: {verification}</span>
            </div>
          </article>
          <p className="mt-5 text-sm">
            {cert.share_name
              ? "Seu nome está visível na verificação pública, conforme autorizado na emissão."
              : "Seu nome fica reservado na verificação pública. Compartilhar o PDF revela o nome nele impresso."}{" "}
            A autenticação do documento deve ser conferida no link de verificação.
          </p>
        </>
      )}
    </main>
  );
}

function CertificateRoute() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  return <CertificatePage key={id + (user?.id ?? "visitor")} />;
}
