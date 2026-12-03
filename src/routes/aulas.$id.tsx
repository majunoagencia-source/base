import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { lessonSchema } from "@/lib/learning";
import { getSupabase } from "@/lib/supabase/client";
import { publicEditorialClient } from "@/lib/editorial";
import { useAuth } from "@/lib/auth-context";
export const Route = createFileRoute("/aulas/$id")({
  head: () => ({
    meta: [{ title: "Aula — Academia BASE" }, { name: "robots", content: "noindex" }],
  }),
  component: LessonPage,
});
function LessonPage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const [lesson, setLesson] = useState<z.infer<typeof lessonSchema> | null>(null);
  const [completed, setCompleted] = useState(false);
  const [message, setMessage] = useState("Carregando aula…");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    if (loading) {
      return;
    }
    setLesson(null);
    setCompleted(false);
    void (async () => {
      try {
        const client = user ? getSupabase() : publicEditorialClient();
        const { data, error } = await client.from("lessons").select("*").eq("id", id).maybeSingle();
        if (error || !data) {
          throw new Error("Aula indisponível ou acesso não autorizado.");
        }
        const l = lessonSchema.parse(data);
        if (active) {
          setLesson(l);
          setMessage("");
        }
        if (user) {
          const result = await client
            .from("lesson_progress")
            .select("completed")
            .eq("user_id", user.id)
            .eq("lesson_id", id)
            .maybeSingle();
          if (result.error) {
            throw new Error("Não foi possível recuperar o progresso.");
          }
          const progress = z.object({ completed: z.boolean() }).nullable().parse(result.data);
          if (active) {
            setCompleted(progress?.completed ?? false);
          }
        }
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : "Não foi possível carregar.");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [id, user, loading]);
  const video =
    lesson?.video_url && lesson.video_url.startsWith("https://") ? lesson.video_url : null;
  return (
    <main className="mx-auto max-w-4xl px-5 py-14">
      <Link to="/academia" className="text-link">
        Academia BASE
      </Link>
      <p role="status" className="mt-6">
        {message}
      </p>
      {lesson && (
        <>
          <h1 className="mt-5 text-4xl md:text-5xl">{lesson.title}</h1>
          {video ? (
            <div className="mt-8">
              <a className="text-link" href={video} target="_blank" rel="noreferrer">
                Abrir vídeo autorizado em outra aba
              </a>
              <p className="mt-3 text-sm text-muted-foreground">
                Player integrado depende da configuração do provedor de vídeo.
              </p>
            </div>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">
              Esta aula não tem vídeo configurado.
            </p>
          )}
          <div className="mt-8 whitespace-pre-wrap text-lg leading-relaxed">{lesson.body}</div>
          {user ? (
            <button
              className="editorial-button mt-8"
              type="button"
              disabled={busy}
              aria-pressed={completed}
              onClick={async () => {
                setBusy(true);
                const { error } = await getSupabase().from("lesson_progress").upsert({
                  user_id: user.id,
                  lesson_id: id,
                  completed: !completed,
                  updated_at: new Date().toISOString(),
                });
                if (error) {
                  setMessage("Não foi possível salvar o progresso.");
                } else {
                  setCompleted(!completed);
                  setMessage("Progresso salvo na conta.");
                }
                setBusy(false);
              }}
            >
              {completed ? "Marcar como não concluída" : "Concluir aula"}
            </button>
          ) : (
            <Link to="/conta" className="editorial-button mt-8">
              Entre para salvar progresso
            </Link>
          )}
        </>
      )}
    </main>
  );
}
