import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { Classroom } from "@/components/academy/Classroom";
export const Route = createFileRoute("/aulas/$id")({
  head: () => ({
    meta: [{ title: "Sala de aula — Academia BASE" }, { name: "robots", content: "noindex" }],
  }),
  component: LessonRoute,
});

function LessonRoute() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  return <Classroom key={id + (user?.id ?? "visitor")} lessonId={id} />;
}
