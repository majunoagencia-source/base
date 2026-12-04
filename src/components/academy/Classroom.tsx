import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { Check, ChevronLeft, ChevronRight, Download, PlayCircle } from "lucide-react";
import { useAuth, canEdit } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import { publicEditorialClient } from "@/lib/editorial";
import { courseSchema, lessonSchema, moduleSchema } from "@/lib/learning";
import { assetSchema, videoSource } from "@/lib/academy";
import type { CourseAsset, VideoSource } from "@/lib/academy";
import { LessonPlayer } from "./LessonPlayer";
import { CourseCertificatePanel, LessonDiscussion } from "./LessonCommunity";
const navSchema = lessonSchema.pick({
  id: true,
  module_id: true,
  title: true,
  position: true,
  published: true,
});
export function Classroom({ lessonId }: { lessonId: string }) {
  const { user, roles, loading } = useAuth();
  const [lesson, setLesson] = useState<z.infer<typeof lessonSchema> | null>(null);
  const [course, setCourse] = useState<z.infer<typeof courseSchema> | null>(null);
  const [modules, setModules] = useState<Array<z.infer<typeof moduleSchema>>>([]);
  const [lessons, setLessons] = useState<Array<z.infer<typeof navSchema>>>([]);
  const [materials, setMaterials] = useState<Array<CourseAsset>>([]);
  const [source, setSource] = useState<VideoSource | null>(null);
  const [completed, setCompleted] = useState(false);
  const [completedIds, setCompletedIds] = useState<Array<string>>([]);
  const [position, setPosition] = useState(0);
  const currentPosition = useRef(0);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const [message, setMessage] = useState("Carregando sua aula…");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    setLesson(null);
    setCourse(null);
    setSource(null);
    setMaterials([]);
    setCompleted(false);
    setCompletedIds([]);
    setPosition(0);
    currentPosition.current = 0;
    setMessage("Carregando sua aula…");
    if (loading) return;
    void (async () => {
      const client = user ? getSupabase() : publicEditorialClient();
      const result = await client.from("lessons").select("*").eq("id", lessonId).maybeSingle();
      if (result.error || !result.data)
        throw new Error("Aula indisponível ou acesso não autorizado.");
      const row = lessonSchema.parse(result.data);
      const m = await client.from("course_modules").select("*").eq("id", row.module_id).single();
      if (m.error) throw m.error;
      const module = moduleSchema.parse(m.data);
      const c = await client.from("courses").select("*").eq("id", module.course_id).single();
      if (c.error) throw c.error;
      const parsedCourse = courseSchema.parse(c.data);
      const mods = await client
        .from("course_modules")
        .select("*")
        .eq("course_id", module.course_id)
        .order("position");
      if (mods.error) throw mods.error;
      const parsedModules = z.array(moduleSchema).parse(mods.data);
      const nav = await client
        .from("lessons")
        .select("id,module_id,title,position,published")
        .in(
          "module_id",
          parsedModules.map((item) => item.id),
        )
        .order("position");
      if (nav.error) throw nav.error;
      let media = videoSource(row.video_url);
      let savedPosition = 0;
      let done = false;
      let doneIds: Array<string> = [];
      let files: Array<CourseAsset> = [];
      if (user) {
        const [assets, progress] = await Promise.all([
          client
            .from("course_assets")
            .select("*")
            .eq("lesson_id", lessonId)
            .order("created_at", { ascending: false }),
          client
            .from("lesson_progress")
            .select("lesson_id,completed,seconds")
            .eq("user_id", user.id),
        ]);
        if (assets.error || progress.error)
          throw new Error("Não foi possível recuperar materiais ou progresso.");
        const all = z.array(assetSchema).parse(assets.data);
        files = all.filter((asset) => asset.kind === "material");
        const video = all.find((asset) => asset.kind === "video");
        if (video) {
          const url = await client.storage
            .from("base-classroom")
            .createSignedUrl(video.storage_path, 3600);
          if (url.error) throw new Error("Não foi possível autorizar o vídeo.");
          media = { kind: "native", url: url.data.signedUrl };
        }
        const states = z
          .array(z.object({ lesson_id: z.uuid(), completed: z.boolean(), seconds: z.number() }))
          .parse(progress.data);
        const own = states.find((item) => item.lesson_id === lessonId);
        savedPosition = own?.seconds ?? 0;
        done = own?.completed ?? false;
        doneIds = states.filter((item) => item.completed).map((item) => item.lesson_id);
      }
      if (active) {
        setLesson(row);
        setCourse(parsedCourse);
        setModules(parsedModules);
        setLessons(z.array(navSchema).parse(nav.data));
        setMaterials(files);
        setSource(media);
        setPosition(savedPosition);
        currentPosition.current = savedPosition;
        setCompleted(done);
        setCompletedIds(doneIds);
        setMessage("");
      }
    })().catch((error) => {
      if (active)
        setMessage(error instanceof Error ? error.message : "Não foi possível carregar esta aula.");
    });
    return () => {
      active = false;
    };
  }, [lessonId, user, loading, reload]);
  const ordered = modules.flatMap((module) =>
    lessons.filter((item) => item.module_id === module.id),
  );
  const index = ordered.findIndex((item) => item.id === lessonId);
  const previous = ordered[index - 1];
  const next = ordered[index + 1];
  const manager = canEdit(roles) || (roles.includes("teacher") && course?.teacher_id === user?.id);
  const count = ordered.filter((item) => completedIds.includes(item.id)).length;
  const save = (seconds: number, ended: boolean) => {
    currentPosition.current = seconds;
    if (!user) return;
    const target = lessonId;
    chain.current = chain.current
      .catch(() => {})
      .then(async () => {
        if (!alive.current) return;
        const result = await getSupabase().rpc("save_lesson_progress", {
          p_lesson: target,
          p_seconds: seconds,
          p_completed: ended ? true : null,
        });
        if (!alive.current) return;
        if (result.error) {
          setMessage("Não foi possível salvar o ponto da aula. Tente novamente antes de sair.");
          return;
        }
        if (ended) {
          setCompleted(true);
          setCompletedIds((ids) => (ids.includes(target) ? ids : [...ids, target]));
        }
      });
  };
  return (
    <main className="academy-classroom">
      <div className="academy-classroom-top">
        <Link to="/academia">Academia BASE</Link>
        {course && (
          <Link to="/cursos/$slug" params={{ slug: course.slug }}>
            {course.title}
          </Link>
        )}
      </div>
      <p role="status" className="academy-classroom-message">
        {message}
      </p>
      {!lesson && !loading && message.includes("autorizado") && (
        <Link to="/conta" className="editorial-button">
          Entrar na minha conta
        </Link>
      )}
      {lesson && course && (
        <div className="academy-classroom-grid">
          <article>
            <div className="academy-lesson-heading">
              <p>APRENDA. EXPERIMENTE. EVOLUA.</p>
              <h1>{lesson.title}</h1>
            </div>
            {source ? (
              <LessonPlayer
                key={lessonId + source.url}
                source={source}
                position={position}
                onProgress={save}
                onRenew={() => setReload((value) => value + 1)}
              />
            ) : (
              <div className="academy-video-empty">
                <PlayCircle size={40} />
                <p>
                  {!user
                    ? "Entre na sua conta para acessar vídeos e materiais privados."
                    : lesson.video_url
                      ? "O link atual não é compatível com o player. O professor pode configurar MP4, WebM, Vimeo ou YouTube."
                      : "O professor ainda não disponibilizou o vídeo desta aula."}
                </p>
                {!user && (
                  <Link to="/conta" className="text-link">
                    Entrar na BASE
                  </Link>
                )}
              </div>
            )}
            <div className="academy-lesson-actions">
              {user && (
                <button
                  type="button"
                  className="editorial-button"
                  disabled={busy}
                  aria-pressed={completed}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await chain.current.catch(() => {});
                      const result = await getSupabase().rpc("save_lesson_progress", {
                        p_lesson: lessonId,
                        p_seconds: currentPosition.current,
                        p_completed: !completed,
                      });
                      if (result.error) throw result.error;
                      setCompleted(!completed);
                      setCompletedIds((ids) =>
                        completed
                          ? ids.filter((id) => id !== lessonId)
                          : [...new Set([...ids, lessonId])],
                      );
                      setMessage("Progresso salvo na sua conta.");
                    } catch {
                      setMessage("Não foi possível atualizar a conclusão.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {completed ? (
                    <>
                      <Check size={16} /> Aula concluída
                    </>
                  ) : (
                    "Marcar aula como concluída"
                  )}
                </button>
              )}
              <div>
                {previous && (
                  <Link to="/aulas/$id" params={{ id: previous.id }}>
                    <ChevronLeft size={16} /> Anterior
                  </Link>
                )}
                {next && (
                  <Link to="/aulas/$id" params={{ id: next.id }}>
                    Próxima aula <ChevronRight size={16} />
                  </Link>
                )}
              </div>
            </div>
            <section className="academy-lesson-text">
              <h2>Sobre esta aula</h2>
              <p className="whitespace-pre-wrap">
                {lesson.body || "O conteúdo complementar será adicionado pelo professor."}
              </p>
            </section>
            {materials.length > 0 && (
              <section className="academy-materials">
                <h2>Materiais da aula</h2>
                {materials.map((asset) => (
                  <button
                    type="button"
                    key={asset.id}
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const result = await getSupabase()
                          .storage.from("base-classroom")
                          .createSignedUrl(asset.storage_path, 120, { download: asset.name });
                        if (result.error) throw result.error;
                        window.location.assign(result.data.signedUrl);
                      } catch {
                        setMessage("Não foi possível abrir o material.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <Download size={17} />
                    {asset.name}
                    <span>PDF</span>
                  </button>
                ))}
              </section>
            )}
            <LessonDiscussion key={lessonId + user?.id} lessonId={lessonId} manager={manager} />
            <CourseCertificatePanel key={course.id + user?.id} courseId={course.id} />
          </article>
          <aside className="academy-curriculum">
            <p>SEU PERCURSO</p>
            <h2>{course.title}</h2>
            <div className="academy-course-progress">
              <span>
                {count} de {ordered.length} aulas disponíveis concluídas
              </span>
              <progress max={Math.max(1, ordered.length)} value={count} />
            </div>
            {modules.map((module) => (
              <details key={module.id} open={module.id === lesson.module_id}>
                <summary>{module.title}</summary>
                <ol>
                  {ordered
                    .filter((item) => item.module_id === module.id)
                    .map((item) => (
                      <li key={item.id}>
                        <Link
                          to="/aulas/$id"
                          params={{ id: item.id }}
                          aria-current={item.id === lessonId ? "page" : undefined}
                        >
                          {completedIds.includes(item.id) ? (
                            <Check size={15} />
                          ) : (
                            <PlayCircle size={15} />
                          )}
                          <span>
                            {item.title}
                            {!item.published && <small> · rascunho</small>}
                          </span>
                        </Link>
                      </li>
                    ))}
                </ol>
              </details>
            ))}
          </aside>
        </div>
      )}
    </main>
  );
}
