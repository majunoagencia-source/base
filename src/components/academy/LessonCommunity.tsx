import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { commentSchema, certificateSchema, certificateSettingsSchema } from "@/lib/academy";

export function LessonDiscussion({ lessonId, manager }: { lessonId: string; manager: boolean }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<Array<z.infer<typeof commentSchema>>>([]);
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    if (!user) {
      setRows([]);
      return;
    }
    const result = await getSupabase()
      .from("lesson_comments")
      .select("*")
      .eq("lesson_id", lessonId)
      .order("created_at");
    if (result.error) throw new Error("Não foi possível carregar a conversa.");
    setRows(z.array(commentSchema).parse(result.data));
  }, [lessonId, user]);
  useEffect(() => {
    let active = true;
    void load().catch(() => {
      if (active) setMessage("Não foi possível carregar a conversa.");
    });
    return () => {
      active = false;
    };
  }, [load]);
  return (
    <section className="academy-discussion">
      <h2>Conversa sobre a aula</h2>
      <p className="academy-muted">
        Dúvidas e descobertas fazem parte do aprendizado. Comentários de alunos passam pela
        moderação.
      </p>
      <p role="status">{message}</p>
      {user ? (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setMessage("");
            try {
              const result = await getSupabase()
                .from("lesson_comments")
                .insert({
                  lesson_id: lessonId,
                  user_id: user.id,
                  body: body.trim(),
                  status: manager ? "approved" : "pending",
                });
              if (result.error) throw result.error;
              setBody("");
              await load();
              setMessage(manager ? "Resposta publicada." : "Comentário enviado para moderação.");
            } catch {
              setMessage(
                "Não foi possível enviar. Confira o texto e aguarde antes de tentar novamente.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block">
            {manager ? "Responder aos alunos" : "Seu comentário"}
            <textarea
              className="form-input"
              required
              minLength={3}
              maxLength={4000}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </label>
          <button className="editorial-button mt-4" disabled={busy}>
            {busy ? "Enviando…" : manager ? "Publicar resposta" : "Enviar comentário"}
          </button>
        </form>
      ) : (
        <Link to="/conta" className="text-link">
          Entre para participar
        </Link>
      )}
      <div className="academy-comment-list">
        {rows.map((row) => (
          <article key={row.id}>
            <header>
              <strong>{row.user_id === user?.id ? "Você" : "Participante"}</strong>
              <time>{new Date(row.created_at).toLocaleDateString("pt-BR")}</time>
              {row.status !== "approved" && (
                <span>{row.status === "pending" ? "Em moderação" : "Oculto"}</span>
              )}
            </header>
            <p className="whitespace-pre-wrap">{row.body}</p>
            {manager && (
              <div className="flex gap-4 mt-3">
                {(
                  [
                    ["approved", "Aprovar"],
                    ["hidden", "Ocultar"],
                  ] as const
                ).map(([status, label]) => (
                  <button
                    type="button"
                    disabled={busy || row.status === status}
                    className="text-link"
                    key={status}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const result = await getSupabase()
                          .from("lesson_comments")
                          .update({ status })
                          .eq("id", row.id)
                          .select("id")
                          .single();
                        if (result.error) throw result.error;
                        await load();
                      } catch {
                        setMessage("Não foi possível moderar este comentário.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export function CourseCertificatePanel({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<z.infer<typeof certificateSettingsSchema> | null>(null);
  const [certificate, setCertificate] = useState<z.infer<typeof certificateSchema> | null>(null);
  const [name, setName] = useState("");
  const [share, setShare] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setSettings(null);
    setCertificate(null);
    if (!user) return;
    void (async () => {
      const client = getSupabase();
      const [s, c] = await Promise.all([
        client
          .from("course_certificate_settings")
          .select("*")
          .eq("course_id", courseId)
          .maybeSingle(),
        client
          .from("course_certificates")
          .select("*")
          .eq("course_id", courseId)
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);
      if (!active) return;
      if (s.error || c.error) {
        setMessage("Não foi possível consultar certificados.");
        return;
      }
      setSettings(certificateSettingsSchema.nullable().parse(s.data));
      setCertificate(certificateSchema.nullable().parse(c.data));
    })().catch(() => {
      if (active) setMessage("Não foi possível consultar certificados.");
    });
    return () => {
      active = false;
    };
  }, [courseId, user]);
  if (!user) return null;
  if (!settings?.enabled && !certificate && !message) return null;
  return (
    <section className="academy-certificate-panel">
      <h2>Seu certificado BASE</h2>
      <p>
        Após concluir todas as aulas publicadas, confira seu nome e emita o certificado de curso
        livre. A conclusão segue o progresso registrado na sua conta.
      </p>
      <p role="status">{message}</p>
      {certificate ? (
        <Link
          className="editorial-button mt-4"
          to="/certificados/$id"
          params={{ id: certificate.id }}
        >
          {certificate.revoked_at ? "Consultar certificado revogado" : "Abrir meu certificado"}
        </Link>
      ) : (
        settings?.enabled && (
          <form
            className="mt-5 space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setMessage("");
              try {
                const result = await getSupabase().rpc("issue_course_certificate", {
                  p_course: courseId,
                  p_name: name.trim(),
                  p_share_name: share,
                });
                if (result.error) throw result.error;
                const id = z.uuid().parse(result.data);
                const saved = await getSupabase()
                  .from("course_certificates")
                  .select("*")
                  .eq("id", id)
                  .single();
                if (saved.error) throw saved.error;
                setCertificate(certificateSchema.parse(saved.data));
              } catch {
                setMessage(
                  "Não foi possível emitir. Conclua todas as aulas publicadas, confira o nome e verifique seu acesso ao curso.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="block">
              Nome completo para o certificado
              <input
                className="form-input"
                required
                minLength={3}
                maxLength={140}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="flex gap-3 items-start">
              <input
                type="checkbox"
                checked={share}
                onChange={(event) => setShare(event.target.checked)}
              />
              Permitir que meu nome apareça na página pública de verificação. Sem esta opção, ele
              fica reservado.
            </label>
            <button className="editorial-button" disabled={busy}>
              {busy ? "Emitindo…" : "Concluir e emitir certificado"}
            </button>
          </form>
        )
      )}
    </section>
  );
}
