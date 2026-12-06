import { PortalStudio } from "@/components/admin/PortalStudio";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";
import { CouponAdmin } from "./CouponAdmin";
import { BillingConnection } from "./BillingConnection";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { useAuth, canEdit } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import { CourseStudio, TeacherManager } from "@/components/academy/CourseStudio";
import { videoSource } from "@/lib/academy";
import { courseSchema, moduleSchema, lessonSchema } from "@/lib/learning";

export function LearningAdmin() {
  const { user, roles, loading } = useAuth();
  if (loading) {
    return <main className="editorial-wrap section-space">Verificando acesso…</main>;
  }
  if (!user || (!canEdit(roles) && !roles.includes("teacher"))) {
    return (
      <main className="editorial-wrap section-space">
        <h1 className="text-4xl">Gestão de ensino e acervo</h1>
        <p className="mt-5">Acesso restrito a professores autorizados e editores.</p>
        <Link to="/conta" className="editorial-button mt-5">
          Minha conta
        </Link>
      </main>
    );
  }
  return (
    <Workspace
      key={user.id}
      userId={user.id}
      editor={canEdit(roles)}
      plansAdmin={roles.some((r) => ["admin", "superadmin"].includes(r))}
    />
  );
}
function Workspace({
  userId,
  editor,
  plansAdmin,
}: {
  userId: string;
  editor: boolean;
  plansAdmin: boolean;
}) {
  const [courses, setCourses] = useState<Array<z.infer<typeof courseSchema>>>([]);
  const [modules, setModules] = useState<Array<z.infer<typeof moduleSchema>>>([]);
  const [lessons, setLessons] = useState<Array<z.infer<typeof lessonSchema>>>([]);
  const [teacherId, setTeacherId] = useState(userId);
  const [teachers, setTeachers] = useState<Array<{ id: string; email: string }>>([]);
  const [lessonPublished, setLessonPublished] = useState(true);
  const loadTeachers = useCallback(async () => {
    if (!plansAdmin) return;
    const result = await getSupabase().rpc("list_teachers");
    if (result.error) throw result.error;
    setTeachers(z.array(z.object({ id: z.uuid(), email: z.email() })).parse(result.data));
  }, [plansAdmin]);
  useEffect(() => {
    void loadTeachers().catch(() => setMessage("Não foi possível consultar professores."));
  }, [loadTeachers]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [premium, setPremium] = useState(false);
  const [published, setPublished] = useState(false);
  const [moduleId, setModuleId] = useState("");
  const [moduleTitle, setModuleTitle] = useState("");
  const [modulePosition, setModulePosition] = useState(1);
  const [lessonId, setLessonId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [body, setBody] = useState("");
  const [video, setVideo] = useState("");
  const [preview, setPreview] = useState(false);
  const [lessonPosition, setLessonPosition] = useState(1);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const client = getSupabase();
    let query = client.from("courses").select("*");
    if (!editor) {
      query = query.eq("teacher_id", userId);
    }
    const c = await query.order("created_at");
    if (c.error) {
      throw c.error;
    }
    const parsed = z.array(courseSchema).parse(c.data);
    setCourses(parsed);
    const ids = parsed.map((i) => i.id);
    const m =
      ids.length > 0
        ? await client.from("course_modules").select("*").in("course_id", ids).order("position")
        : { data: [], error: null };
    if (m.error) {
      throw m.error;
    }
    const ms = z.array(moduleSchema).parse(m.data);
    setModules(ms);
    const mids = ms.map((i) => i.id);
    const l =
      mids.length > 0
        ? await client.from("lessons").select("*").in("module_id", mids).order("position")
        : { data: [], error: null };
    if (l.error) {
      throw l.error;
    }
    setLessons(z.array(lessonSchema).parse(l.data));
  }, [userId, editor]);
  useEffect(() => {
    void load().catch(() => {
      setMessage("Não foi possível carregar os recursos.");
    });
  }, [load]);
  async function run(event: FormEvent, action: () => Promise<void>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await action();
      await load();
      setMessage("Alterações salvas no banco.");
    } catch (error) {
      setMessage(
        error instanceof Error && error.message.startsWith("Informe")
          ? error.message
          : "Não foi possível salvar. Confira permissões, campos e posições já utilizadas.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="editorial-wrap section-space">
      <Link to="/admin" className="text-link">
        Painel editorial
      </Link>
      <h1 className="mt-6 text-5xl">Ensino e acervo</h1>
      {plansAdmin && (
        <>
          <PortalStudio />
          <AnalyticsDashboard />
        </>
      )}
      <p className="mt-5 text-muted-foreground">
        Conteúdo real, sob suas permissões. Publicar um curso não cria aulas ou certificados
        automaticamente. Configure o modelo e envie os arquivos no estúdio do curso abaixo.
      </p>
      <p role="status" className="my-6">
        {message}
      </p>
      <div className="grid gap-12 lg:grid-cols-3">
        <section>
          <h2 className="text-3xl">Curso</h2>
          <label className="mt-4 block">
            Editar curso
            <select
              className="form-input"
              value={courseId}
              onChange={(e) => {
                const id = e.target.value;
                setCourseId(id);
                setTeacherId(courses.find((item) => item.id === id)?.teacher_id ?? userId);
                setModuleId("");
                setLessonId("");
                const c = courses.find((i) => i.id === id);
                setTitle(c?.title ?? "");
                setSlug(c?.slug ?? "");
                setDescription(c?.description ?? "");
                setPremium(c?.access_level === "premium");
                setPublished(c?.published ?? false);
              }}
            >
              <option value="">Novo curso</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) =>
              void run(e, async () => {
                const value = z
                  .object({
                    title: z.string().min(3).max(200),
                    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
                    description: z.string().max(10_000),
                  })
                  .parse({ title, slug, description });
                const data = {
                  ...value,
                  access_level: premium ? "premium" : "public",
                  published,
                  ...(plansAdmin ? { teacher_id: teacherId } : {}),
                };
                const result = courseId
                  ? await getSupabase().from("courses").update(data).eq("id", courseId)
                  : await getSupabase()
                      .from("courses")
                      .insert({ ...data, teacher_id: plansAdmin ? teacherId : userId });
                if (result.error) {
                  throw result.error;
                }
              })
            }
          >
            <label className="block">
              Título
              <input
                required
                minLength={3}
                maxLength={200}
                className="form-input"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                }}
              />
            </label>
            <label className="block">
              Slug
              <input
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                className="form-input"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                }}
              />
            </label>
            <label className="block">
              Descrição
              <textarea
                className="form-input"
                maxLength={10_000}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                }}
              />
            </label>
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={premium}
                onChange={(e) => {
                  setPremium(e.target.checked);
                }}
              />
              Exclusivo para membros premium
            </label>
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => {
                  setPublished(e.target.checked);
                }}
              />
              Publicar curso
            </label>
            {plansAdmin && (
              <label className="block">
                Professor responsável
                <select
                  className="form-input"
                  value={teacherId}
                  onChange={(event) => setTeacherId(event.target.value)}
                >
                  <option value={userId}>Minha conta</option>
                  {teachers
                    .filter((teacher) => teacher.id !== userId)
                    .map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.email}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <button className="editorial-button" disabled={busy}>
              Salvar curso
            </button>
          </form>
        </section>
        <section>
          <h2 className="text-3xl">Módulo</h2>
          <p className="mt-4 text-sm">
            Selecione um curso à esquerda. Para adicionar, escolha Novo módulo.
          </p>
          <label className="mt-4 block">
            Editar módulo
            <select
              className="form-input"
              value={moduleId}
              onChange={(e) => {
                setModuleId(e.target.value);
                setLessonId("");
                const m = modules.find((i) => i.id === e.target.value);
                setModuleTitle(m?.title ?? "");
                setModulePosition(m?.position ?? 1);
              }}
            >
              <option value="">Novo módulo</option>
              {modules
                .filter((m) => m.course_id === courseId)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.position}. {m.title}
                  </option>
                ))}
            </select>
          </label>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) =>
              void run(e, async () => {
                if (!courseId) {
                  throw new Error("Informe o curso.");
                }
                const data = { course_id: courseId, title: moduleTitle, position: modulePosition };
                const result = moduleId
                  ? await getSupabase().from("course_modules").update(data).eq("id", moduleId)
                  : await getSupabase().from("course_modules").insert(data);
                if (result.error) {
                  throw result.error;
                }
              })
            }
          >
            <label className="block">
              Título do módulo
              <input
                className="form-input"
                required
                maxLength={200}
                value={moduleTitle}
                onChange={(e) => {
                  setModuleTitle(e.target.value);
                }}
              />
            </label>
            <label className="block">
              Ordem
              <input
                className="form-input"
                type="number"
                min={1}
                required
                value={modulePosition}
                onChange={(e) => {
                  setModulePosition(Number(e.target.value));
                }}
              />
            </label>
            <button className="editorial-button" disabled={busy || !courseId}>
              Salvar módulo
            </button>
          </form>
        </section>
        <section>
          <h2 className="text-3xl">Aula</h2>
          <p className="mt-4 text-sm">Selecione um módulo para editar suas aulas.</p>
          <label className="mt-4 block">
            Editar aula
            <select
              className="form-input"
              value={lessonId}
              onChange={(e) => {
                setLessonId(e.target.value);
                const l = lessons.find((i) => i.id === e.target.value);
                setLessonTitle(l?.title ?? "");
                setBody(l?.body ?? "");
                setVideo(l?.video_url ?? "");
                setPreview(l?.free_preview ?? false);
                setLessonPublished(l?.published ?? true);
                setLessonPosition(l?.position ?? 1);
              }}
            >
              <option value="">Nova aula</option>
              {lessons
                .filter((l) => l.module_id === moduleId)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.position}. {l.title}
                  </option>
                ))}
            </select>
          </label>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) =>
              void run(e, async () => {
                if (!moduleId) {
                  throw new Error("Informe o módulo.");
                }
                if (video && !z.url().safeParse(video).success) {
                  throw new Error("Informe uma URL válida.");
                }
                if (video && !videoSource(video))
                  throw new Error("Use link HTTPS de MP4/WebM, Vimeo ou YouTube compatível.");
                if (video && !video.startsWith("https://")) {
                  throw new Error("Informe uma URL HTTPS autorizada.");
                }
                const data = {
                  module_id: moduleId,
                  title: lessonTitle,
                  body,
                  video_url: video || null,
                  free_preview: preview,
                  published: lessonPublished,
                  position: lessonPosition,
                };
                const result = lessonId
                  ? await getSupabase().from("lessons").update(data).eq("id", lessonId)
                  : await getSupabase().from("lessons").insert(data);
                if (result.error) {
                  throw result.error;
                }
              })
            }
          >
            <label className="block">
              Título da aula
              <input
                className="form-input"
                required
                maxLength={200}
                value={lessonTitle}
                onChange={(e) => {
                  setLessonTitle(e.target.value);
                }}
              />
            </label>
            <label className="block">
              Texto da aula
              <textarea
                className="form-input min-h-48"
                maxLength={50_000}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                }}
              />
            </label>
            <label className="block">
              Link do vídeo (YouTube, Vimeo ou MP4/WebM)
              <input
                className="form-input"
                type="url"
                value={video}
                onChange={(e) => {
                  setVideo(e.target.value);
                }}
              />
            </label>
            <p className="text-xs text-muted-foreground">
              Cole o link do YouTube, inclusive de vídeos não listados. Ative a incorporação no
              YouTube Studio. Quem obtiver esse link poderá assistir fora da BASE. Para usar o vídeo
              enviado no estúdio, deixe este campo vazio.
            </p>
            <label className="block">
              Ordem
              <input
                className="form-input"
                type="number"
                required
                min={1}
                value={lessonPosition}
                onChange={(e) => {
                  setLessonPosition(Number(e.target.value));
                }}
              />
            </label>
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={preview}
                onChange={(e) => {
                  setPreview(e.target.checked);
                }}
              />
              Aula demonstrativa gratuita
            </label>
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={lessonPublished}
                onChange={(event) => setLessonPublished(event.target.checked)}
              />
              Disponibilizar esta aula aos alunos
            </label>

            <button className="editorial-button" disabled={busy || !moduleId}>
              Salvar aula
            </button>
          </form>
        </section>
      </div>
      {editor && <LibraryUpload />}
      {plansAdmin && <PlansAdmin />}
      {courseId && (
        <CourseStudio
          key={courseId}
          courseId={courseId}
          lessonId={lessonId}
          published={courses.find((course) => course.id === courseId)?.published ?? false}
          courseSlug={courses.find((course) => course.id === courseId)?.slug ?? slug}
        />
      )}
      {plansAdmin && <BillingConnection />}
      {plansAdmin && <CouponAdmin userId={userId} />}
      {plansAdmin && <TeacherManager onChanged={loadTeachers} />}
    </main>
  );
}

function LibraryUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [license, setLicense] = useState("");
  const [rights, setRights] = useState("");
  const [free, setFree] = useState(false);
  const [download, setDownload] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section className="mt-14 border-t border-border pt-8">
      <h2 className="text-3xl">Publicar material autorizado</h2>
      <p className="mt-4 text-sm">
        PDF até 20 MB, bucket privado. Confirme autoria, licença e autorização antes de enviar.
      </p>
      <form
        className="mt-6 grid gap-5 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          let path = "";
          try {
            if (!file || file.size > 20_971_520 || file.type !== "application/pdf") {
              throw new Error("Selecione um PDF de até 20 MB.");
            }
            const prefix = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
            if (prefix !== "%PDF-") {
              throw new Error("O arquivo não possui cabeçalho PDF válido.");
            }
            path = crypto.randomUUID() + ".pdf";
            const client = getSupabase();
            const upload = await client.storage
              .from("base-library")
              .upload(path, file, { contentType: "application/pdf", upsert: false });
            if (upload.error) {
              throw new Error("Não foi possível enviar o arquivo.");
            }
            const row = await client.from("library_items").insert({
              title,
              author,
              license,
              distribution_rights: rights,
              storage_path: path,
              access_level: free ? "public" : "premium",
              allow_download: download,
              published: true,
            });
            if (row.error) {
              await client.storage.from("base-library").remove([path]);
              throw new Error(
                "Não foi possível publicar os metadados. O arquivo foi solicitado para remoção.",
              );
            }
            setMessage("Material publicado com acesso protegido.");
            setFile(null);
          } catch (error) {
            setMessage(error instanceof Error ? error.message : "Não foi possível publicar.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Título
          <input
            required
            className="form-input"
            maxLength={200}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
            }}
          />
        </label>
        <label>
          Autor
          <input
            required
            className="form-input"
            maxLength={200}
            value={author}
            onChange={(e) => {
              setAuthor(e.target.value);
            }}
          />
        </label>
        <label>
          Licença
          <input
            required
            className="form-input"
            maxLength={1000}
            placeholder="Autoria própria / licença com identificação"
            value={license}
            onChange={(e) => {
              setLicense(e.target.value);
            }}
          />
        </label>
        <label>
          Direitos de distribuição
          <textarea
            required
            className="form-input"
            maxLength={2000}
            value={rights}
            onChange={(e) => {
              setRights(e.target.value);
            }}
          />
        </label>
        <label>
          Arquivo PDF
          <input
            required
            className="form-input"
            type="file"
            accept="application/pdf"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
            }}
          />
        </label>
        <div className="space-y-4">
          <label className="flex gap-3">
            <input
              type="checkbox"
              checked={free}
              onChange={(e) => {
                setFree(e.target.checked);
              }}
            />
            Material de acesso gratuito
          </label>
          <label className="flex gap-3">
            <input
              type="checkbox"
              checked={download}
              onChange={(e) => {
                setDownload(e.target.checked);
              }}
            />
            Licença permite download
          </label>
        </div>
        <button disabled={busy} className="editorial-button justify-self-start">
          {busy ? "Enviando…" : "Publicar PDF autorizado"}
        </button>
        <p role="status">{message}</p>
      </form>
    </section>
  );
}

function PlansAdmin() {
  const schema = z.object({
    id: z.uuid(),
    name: z.string(),
    interval: z.enum(["month", "year"]),
    price_cents: z.number().nullable(),
    benefits: z.array(z.string()),
    active: z.boolean(),
  });
  const [plans, setPlans] = useState<Array<z.infer<typeof schema>>>([]);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [interval, setInterval] = useState<"month" | "year">("month");
  const [price, setPrice] = useState("");
  const [benefits, setBenefits] = useState("");
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await getSupabase().from("plans").select("*").order("name");
    if (error) {
      throw error;
    }
    setPlans(z.array(schema).parse(data));
  }, []);
  useEffect(() => {
    void load().catch(() => {
      setMessage("Não foi possível carregar os planos.");
    });
  }, [load]);
  return (
    <section className="mt-14 border-t border-border pt-8">
      <h2 className="text-3xl">Configurar planos do Clube</h2>
      <p className="mt-4 text-sm">
        Preços e benefícios são decisões da administração. O provedor escolhido é Mercado Pago. A
        disponibilidade do checkout depende da configuração segura do servidor. Confira o status na
        seção de conexão com o Mercado Pago. Não insira chaves secretas neste formulário.
      </p>
      <label className="mt-5 block max-w-xl">
        Plano
        <select
          className="form-input"
          value={id}
          onChange={(e) => {
            setId(e.target.value);
            const p = plans.find((i) => i.id === e.target.value);
            setName(p?.name ?? "");
            setInterval(p?.interval ?? "month");
            setPrice(
              p?.price_cents === null || p?.price_cents === undefined
                ? ""
                : String(p.price_cents / 100),
            );
            setBenefits(p?.benefits.join("\n") ?? "");
            setActive(p?.active ?? false);
          }}
        >
          <option value="">Novo plano</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <form
        className="mt-6 grid gap-5 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            const data = {
              name,
              interval,
              price_cents: price === "" ? null : Math.round(Number(price) * 100),
              benefits: benefits
                .split("\n")
                .map((b) => b.trim())
                .filter(Boolean),
              active,
            };
            const result = id
              ? await getSupabase().from("plans").update(data).eq("id", id)
              : await getSupabase().from("plans").insert(data);
            if (result.error) {
              throw result.error;
            }
            await load();
            setMessage("Plano salvo. Isso não ativa cobrança real.");
          } catch {
            setMessage("Não foi possível salvar. Confira os valores e suas permissões.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Nome
          <input
            required
            maxLength={100}
            className="form-input"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
          />
        </label>
        <label>
          Periodicidade
          <select
            className="form-input"
            value={interval}
            onChange={(e) => {
              setInterval(z.enum(["month", "year"]).parse(e.target.value));
            }}
          >
            <option value="month">Mensal</option>
            <option value="year">Anual</option>
          </select>
        </label>
        <label>
          Preço de referência (R$)
          <input
            className="form-input"
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
            }}
          />
        </label>
        <label>
          Benefícios, um por linha
          <textarea
            className="form-input"
            value={benefits}
            onChange={(e) => {
              setBenefits(e.target.value);
            }}
          />
        </label>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => {
              setActive(e.target.checked);
            }}
          />
          Exibir plano no Clube
        </label>
        <button disabled={busy} className="editorial-button justify-self-start">
          Salvar plano
        </button>
        <p role="status">{message}</p>
      </form>
    </section>
  );
}
