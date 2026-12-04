import { CourseAccess } from "@/components/academy/CourseAccess";
import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { courseSchema, moduleSchema, lessonSchema } from "@/lib/learning";
import { publicEditorialClient } from "@/lib/editorial";
import { getSupabase } from "@/lib/supabase/client";
import { CourseCertificatePanel } from "@/components/academy/LessonCommunity";
import { whatsappShare } from "@/lib/academy";
import { useAuth } from "@/lib/auth-context";
export const Route = createFileRoute("/cursos/$slug")({
  loader: async ({ params }) => {
    const { data, error } = await publicEditorialClient()
      .from("courses")
      .select("*")
      .eq("slug", params.slug)
      .eq("published", true)
      .maybeSingle();
    if (error) {
      throw new Error("Catálogo indisponível.");
    }
    if (!data) {
      throw notFound();
    }
    return courseSchema.parse(data);
  },
  head: ({ loaderData }) => ({
    meta: [{ title: (loaderData?.title ?? "Curso") + " — Academia BASE" }],
  }),
  component: CoursePage,
});
function CoursePage() {
  const course = Route.useLoaderData();
  const { user, loading } = useAuth();
  const [modules, setModules] = useState<Array<z.infer<typeof moduleSchema>>>([]);
  const [lessons, setLessons] = useState<Array<z.infer<typeof lessonSchema>>>([]);
  const [message, setMessage] = useState("Carregando aulas…");
  useEffect(() => {
    let active = true;
    if (loading) {
      return;
    }
    void (async () => {
      try {
        const client = user ? getSupabase() : publicEditorialClient();
        const m = await client
          .from("course_modules")
          .select("*")
          .eq("course_id", course.id)
          .order("position");
        if (m.error) {
          throw m.error;
        }
        const parsed = z.array(moduleSchema).parse(m.data);
        const ids = parsed.map((i) => i.id);
        const l =
          ids.length > 0
            ? await client.from("lessons").select("*").in("module_id", ids).order("position")
            : { data: [], error: null };
        if (l.error) {
          throw l.error;
        }
        if (active) {
          setModules(parsed);
          setLessons(z.array(lessonSchema).parse(l.data));
          setMessage("");
        }
      } catch {
        if (active) {
          setMessage("Não foi possível carregar as aulas. Tente novamente.");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [course.id, user, loading]);
  return (
    <main className="editorial-wrap section-space">
      <Link className="text-link" to="/academia">
        Academia BASE
      </Link>
      <h1 className="mt-6 text-5xl">{course.title}</h1>
      <p className="mt-5 max-w-3xl leading-relaxed">{course.description}</p>
      <CourseAccess premium={course.access_level === "premium"} />
      <div id="aulas-do-curso" className="scroll-mt-6" />
      <p role="status" className="mt-6">
        {message}
      </p>
      {modules.map((module) => (
        <section key={module.id} className="mt-9 border-t border-border pt-6">
          <h2 className="text-3xl">{module.title}</h2>
          <ul className="mt-4 divide-y divide-border">
            {lessons
              .filter((l) => l.module_id === module.id)
              .map((lesson) => (
                <li key={lesson.id}>
                  <Link className="block py-4" to="/aulas/$id" params={{ id: lesson.id }}>
                    {lesson.title}
                    {lesson.free_preview ? " · aula demonstrativa" : ""}
                  </Link>
                </li>
              ))}
          </ul>
          {!lessons.some((l) => l.module_id === module.id) && (
            <p className="mt-4 text-muted-foreground">
              As aulas deste módulo são restritas à sua permissão ou ainda não foram
              disponibilizadas.
            </p>
          )}
        </section>
      ))}
      {modules.length === 0 && !message && <p className="mt-6">Módulos ainda não publicados.</p>}
      <CourseCertificatePanel key={course.id + (user?.id ?? "visitor")} courseId={course.id} />
      <a
        href={whatsappShare(course.title, "https://basegastronomia.com.br/cursos/" + course.slug)}
        target="_blank"
        rel="noreferrer"
        className="text-link mt-8 inline-block"
      >
        Compartilhar curso no WhatsApp
      </a>
    </main>
  );
}
