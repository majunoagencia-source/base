import { hasPaidAccess } from "@/lib/membership";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
import { certificateSchema } from "@/lib/academy";
const progressSchema = z.object({
  completed: z.boolean(),
  lesson: z
    .object({
      module: z
        .object({
          course: z.object({ id: z.uuid(), title: z.string(), slug: z.string() }).nullable(),
        })
        .nullable(),
    })
    .nullable(),
});
export function MemberAcademy({ userId }: { userId: string }) {
  const [courses, setCourses] = useState<
    Array<{ id: string; title: string; slug: string; completed: number }>
  >([]);
  const [certificates, setCertificates] = useState<Array<z.infer<typeof certificateSchema>>>([]);
  const [message, setMessage] = useState("Consultando sua Academia…");
  useEffect(() => {
    let active = true;
    setCourses([]);
    setCertificates([]);
    void (async () => {
      const client = getSupabase();
      const [p, c, subscription] = await Promise.all([
        client
          .from("lesson_progress")
          .select("completed,lesson:lessons(module:course_modules(course:courses(id,title,slug)))")
          .eq("user_id", userId),
        client
          .from("course_certificates")
          .select("*")
          .eq("user_id", userId)
          .order("issued_at", { ascending: false }),
        client.from("subscriptions").select("status,current_period_end").eq("user_id", userId),
      ]);
      if (p.error || c.error || subscription.error)
        throw new Error("Não foi possível carregar sua Academia.");
      const grouped = new Map<
        string,
        { id: string; title: string; slug: string; completed: number }
      >();
      for (const entry of z.array(progressSchema).parse(p.data)) {
        const course = entry.lesson?.module?.course;
        if (course) {
          const current = grouped.get(course.id) ?? { ...course, completed: 0 };
          if (entry.completed) current.completed++;
          grouped.set(course.id, current);
        }
      }
      const subscriptions = z
        .array(z.object({ status: z.string(), current_period_end: z.string() }))
        .parse(subscription.data);
      if (hasPaidAccess(subscriptions)) {
        const included = await client
          .from("courses")
          .select("id,title,slug")
          .eq("published", true)
          .eq("access_level", "premium");
        if (included.error) throw included.error;
        for (const course of z
          .array(z.object({ id: z.uuid(), title: z.string(), slug: z.string() }))
          .parse(included.data)) {
          if (!grouped.has(course.id)) grouped.set(course.id, { ...course, completed: 0 });
        }
      }
      if (active) {
        setCourses([...grouped.values()]);
        setCertificates(z.array(certificateSchema).parse(c.data));
        setMessage("");
      }
    })().catch(() => {
      if (active)
        setMessage("Não foi possível carregar sua Academia. Recarregue para tentar novamente.");
    });
    return () => {
      active = false;
    };
  }, [userId]);
  return (
    <section className="member-academy">
      <header>
        <div>
          <p className="eyebrow">ACADEMIA BASE</p>
          <h2>Meus cursos e certificados</h2>
        </div>
        <Link to="/academia" className="text-link">
          Explorar cursos
        </Link>
      </header>
      <p role="status">{message}</p>
      {courses.map((course) => (
        <Link
          key={course.id}
          className="member-course-row"
          to="/cursos/$slug"
          params={{ slug: course.slug }}
        >
          <strong>{course.title}</strong>
          <span>{course.completed} aulas disponíveis concluídas · Retomar curso →</span>
        </Link>
      ))}
      {!message && courses.length === 0 && (
        <p className="mt-4 text-sm">Você ainda não registrou atividade em cursos.</p>
      )}
      <h3 className="mt-7 text-2xl">Meus certificados</h3>
      {certificates.map((certificate) => (
        <Link
          className="member-course-row"
          key={certificate.id}
          to="/certificados/$id"
          params={{ id: certificate.id }}
        >
          <strong>{certificate.course_title}</strong>
          <span>{certificate.revoked_at ? "Revogado" : "Abrir certificado e baixar PDF"}</span>
        </Link>
      ))}
      {!message && certificates.length === 0 && (
        <p className="mt-3 text-sm">Seus certificados aparecerão aqui após a emissão.</p>
      )}
    </section>
  );
}
