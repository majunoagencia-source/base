import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { Upload, Video, FileText, Award, Share2 } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import {
  assetSchema,
  certificateSettingsSchema,
  certificateSchema,
  defaultCertificateText,
  validateClassroomFile,
  whatsappShare,
} from "@/lib/academy";
import type { CourseAsset } from "@/lib/academy";
import { LessonDiscussion } from "./LessonCommunity";

function AssetUpload({
  courseId,
  lessonId,
  kind,
  onUploaded,
}: {
  courseId: string;
  lessonId: string | null;
  kind: CourseAsset["kind"];
  onUploaded: () => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [rights, setRights] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const label =
    kind === "video"
      ? "Vídeo da aula"
      : kind === "material"
        ? "Material em PDF"
        : "Fundo do certificado";
  return (
    <form
      className="academy-upload-box"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!file) return;
        setBusy(true);
        setMessage("");
        let uploadedPath: string | null = null;
        try {
          if (rights.trim().length < 3)
            throw new Error("Informe sua autoria ou autorização de uso.");
          const extension = await validateClassroomFile(file, kind);
          const path = courseId + "/" + crypto.randomUUID() + "." + extension;
          const client = getSupabase();
          const upload = await client.storage
            .from("base-classroom")
            .upload(path, file, { contentType: file.type, upsert: false });
          if (upload.error)
            throw new Error("Não foi possível enviar o arquivo. Confira tamanho e permissões.");
          uploadedPath = path;
          const saved = await client
            .from("course_assets")
            .insert({
              course_id: courseId,
              lesson_id: lessonId,
              kind,
              name: file.name.slice(0, 180),
              storage_path: path,
              mime_type: file.type,
              size_bytes: file.size,
              rights_note: rights.trim(),
            })
            .select("id")
            .single();
          if (saved.error)
            throw new Error("O arquivo foi enviado, mas seu registro não pôde ser salvo.");
          uploadedPath = null;
          await onUploaded();
          setMessage("Arquivo enviado e registrado.");
        } catch (error) {
          let cleanup = "";
          if (uploadedPath) {
            const result = await getSupabase()
              .storage.from("base-classroom")
              .remove([uploadedPath]);
            if (result.error)
              cleanup = " A limpeza do envio incompleto falhou; consulte o administrador.";
          }
          setMessage((error instanceof Error ? error.message : "Envio indisponível.") + cleanup);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3>
        {kind === "video" ? (
          <Video size={18} />
        ) : kind === "material" ? (
          <FileText size={18} />
        ) : (
          <Award size={18} />
        )}{" "}
        {label}
      </h3>
      <p>
        {kind === "video"
          ? "MP4 ou WebM até 50 MB. O último vídeo enviado será usado nesta aula. Para vídeos maiores, use um link compatível ou hospedagem especializada."
          : kind === "material"
            ? "PDF até 20 MB. Acesso privado, autorizado por aula."
            : "JPEG ou PNG até 2 MB, preferencialmente horizontal. Use um fundo sem texto nas áreas do nome e declaração."}
      </p>
      <input
        aria-label={label}
        type="file"
        required
        accept={
          kind === "video"
            ? "video/mp4,video/webm"
            : kind === "material"
              ? "application/pdf"
              : "image/jpeg,image/png"
        }
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <label className="block mt-4">
        Autoria / autorização
        <input
          className="form-input"
          required
          minLength={3}
          maxLength={1000}
          placeholder="Ex.: material de minha autoria"
          value={rights}
          onChange={(event) => setRights(event.target.value)}
        />
      </label>
      <button className="editorial-button mt-4" disabled={busy || !file}>
        <Upload size={15} />
        {busy ? "Enviando arquivo…" : "Enviar arquivo"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
export function CourseStudio({
  courseId,
  lessonId,
  courseSlug,
  published,
}: {
  courseId: string;
  lessonId: string;
  courseSlug: string;
  published: boolean;
}) {
  const [assets, setAssets] = useState<Array<CourseAsset>>([]);
  const [certificates, setCertificates] = useState<Array<z.infer<typeof certificateSchema>>>([]);
  const [config, setConfig] = useState<z.infer<typeof certificateSettingsSchema>>({
    course_id: courseId,
    enabled: false,
    hours: 1,
    issuer: "BASE — Portal Gastronômico",
    signer: "",
    template_text: defaultCertificateText,
    theme: "forest",
    background_asset_id: null,
  });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [previewBackground, setPreviewBackground] = useState("");
  useEffect(() => {
    let active = true;
    setPreviewBackground("");
    const asset = assets.find((item) => item.id === config.background_asset_id);
    if (asset)
      void getSupabase()
        .storage.from("base-classroom")
        .createSignedUrl(asset.storage_path, 600)
        .then(({ data, error }) => {
          if (active && !error) setPreviewBackground(data.signedUrl);
        });
    return () => {
      active = false;
    };
  }, [assets, config.background_asset_id]);
  const load = useCallback(async () => {
    const client = getSupabase();
    const [files, settings, issued] = await Promise.all([
      client
        .from("course_assets")
        .select("*")
        .eq("course_id", courseId)
        .order("created_at", { ascending: false }),
      client
        .from("course_certificate_settings")
        .select("*")
        .eq("course_id", courseId)
        .maybeSingle(),
      client
        .from("course_certificates")
        .select("*")
        .eq("course_id", courseId)
        .order("issued_at", { ascending: false }),
    ]);
    if (files.error || settings.error || issued.error)
      throw new Error("Não foi possível carregar o estúdio deste curso.");
    setAssets(z.array(assetSchema).parse(files.data));
    setCertificates(z.array(certificateSchema).parse(issued.data));
    if (settings.data) setConfig(certificateSettingsSchema.parse(settings.data));
    setLoaded(true);
  }, [courseId]);
  useEffect(() => {
    void load().catch(() =>
      setMessage("Não foi possível carregar o estúdio. Recarregue para tentar novamente."),
    );
  }, [load]);
  return (
    <section className="academy-studio">
      <header className="academy-studio-heading">
        <div>
          <p>ESTÚDIO DO CURSO</p>
          <h2>Aulas que ganham vida.</h2>
        </div>
        {published ? (
          <a
            className="text-link"
            href={whatsappShare(
              "Conheça este curso da Academia BASE",
              "https://basegastronomia.com.br/cursos/" + courseSlug,
            )}
            target="_blank"
            rel="noreferrer"
          >
            <Share2 size={16} /> Compartilhar no WhatsApp
          </a>
        ) : (
          <span className="academy-muted">Publique o curso para compartilhar o link.</span>
        )}
      </header>
      <p role="status">{message}</p>
      {!loaded ? (
        <p>Consultando arquivos e certificados…</p>
      ) : (
        <>
          {lessonId ? (
            <>
              <div className="academy-studio-grid">
                <AssetUpload
                  courseId={courseId}
                  lessonId={lessonId}
                  key={lessonId + "video"}
                  kind="video"
                  onUploaded={load}
                />
                <AssetUpload
                  courseId={courseId}
                  lessonId={lessonId}
                  key={lessonId + "material"}
                  kind="material"
                  onUploaded={load}
                />
              </div>
              <div className="academy-assets-list">
                {assets
                  .filter((asset) => asset.lesson_id === lessonId)
                  .map((asset) => (
                    <p key={asset.id}>
                      {asset.kind === "video" ? "Vídeo" : "Material"}: <strong>{asset.name}</strong>{" "}
                      · {(asset.size_bytes / 1024 / 1024).toFixed(1)} MB
                    </p>
                  ))}
              </div>
              <LessonDiscussion key={lessonId} lessonId={lessonId} manager />
            </>
          ) : (
            <p className="academy-inline-note">
              Selecione e salve uma aula acima para enviar vídeos, apostilas e moderar a conversa.
            </p>
          )}
          <div className="academy-studio-grid mt-8">
            <form
              className="academy-template-form"
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                setMessage("");
                try {
                  const valid = certificateSettingsSchema.parse({ ...config, course_id: courseId });
                  const result = await getSupabase()
                    .from("course_certificate_settings")
                    .upsert(valid)
                    .select("course_id")
                    .single();
                  if (result.error) throw result.error;
                  await load();
                  setMessage(
                    "Modelo de certificado salvo. Alterações valem para novas emissões; certificados existentes preservam seus dados.",
                  );
                } catch {
                  setMessage(
                    "Não foi possível salvar o modelo. Confira os campos e sua permissão.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h3>Seu modelo de certificado</h3>
              <label className="flex gap-3 my-5">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(event) => setConfig({ ...config, enabled: event.target.checked })}
                />
                Permitir emissão após concluir todas as aulas publicadas
              </label>
              <label className="block">
                Carga horária real do curso (horas)
                <input
                  className="form-input"
                  required
                  type="number"
                  min="0.25"
                  step="0.25"
                  max="1000"
                  value={config.hours}
                  onChange={(event) => setConfig({ ...config, hours: Number(event.target.value) })}
                />
              </label>
              <label className="block mt-4">
                Instituição / emissor
                <input
                  className="form-input"
                  required
                  minLength={3}
                  maxLength={180}
                  value={config.issuer}
                  onChange={(event) => setConfig({ ...config, issuer: event.target.value })}
                />
              </label>
              <label className="block mt-4">
                Nome do responsável pela assinatura
                <input
                  className="form-input"
                  maxLength={180}
                  value={config.signer}
                  onChange={(event) => setConfig({ ...config, signer: event.target.value })}
                />
              </label>
              <label className="block mt-4">
                Modelo visual
                <select
                  className="form-input"
                  value={config.theme}
                  onChange={(event) =>
                    setConfig({
                      ...config,
                      theme: event.target.value === "classic" ? "classic" : "forest",
                    })
                  }
                >
                  <option value="forest">BASE · Verde editorial</option>
                  <option value="classic">Clássico · Dourado</option>
                </select>
              </label>
              <label className="block mt-4">
                Declaração
                <textarea
                  className="form-input"
                  required
                  minLength={20}
                  maxLength={2000}
                  value={config.template_text}
                  onChange={(event) => setConfig({ ...config, template_text: event.target.value })}
                />
              </label>
              <p className="text-sm">
                Campos disponíveis: {"{nome}"}, {"{curso}"} e {"{horas}"}. Certificado de curso
                livre, baseado no progresso declarado e registrado; não representa diploma ou
                credenciamento oficial.
              </p>
              <label className="block mt-4">
                Fundo personalizado
                <select
                  className="form-input"
                  value={config.background_asset_id ?? ""}
                  onChange={(event) =>
                    setConfig({ ...config, background_asset_id: event.target.value || null })
                  }
                >
                  <option value="">Sem imagem de fundo</option>
                  {assets
                    .filter((asset) => asset.kind === "certificate_background")
                    .map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.name}
                      </option>
                    ))}
                </select>
              </label>
              <button className="editorial-button mt-5" disabled={busy}>
                {busy ? "Salvando…" : "Salvar modelo"}
              </button>
            </form>
            <div>
              <AssetUpload
                courseId={courseId}
                lessonId={null}
                kind="certificate_background"
                onUploaded={load}
              />
              <div
                className="academy-template-preview"
                data-theme={config.theme}
                style={
                  previewBackground ? { backgroundImage: `url("${previewBackground}")` } : undefined
                }
              >
                <small>PRÉVIA DO MODELO · SEM EMISSÃO</small>
                <strong>BASE</strong>
                <h3>Certificado de conclusão</h3>
                <h4>Nome do aluno</h4>
                <p>
                  {config.template_text
                    .replaceAll("{nome}", "Nome do aluno")
                    .replaceAll("{curso}", "Título do curso")
                    .replaceAll("{horas}", String(config.hours))}
                </p>
                <span>
                  {config.issuer}
                  <br />
                  {config.signer}
                </span>
              </div>
            </div>
          </div>
          <section className="academy-issued">
            <h3>Certificados emitidos</h3>
            {certificates.length === 0 ? (
              <p>Nenhum certificado emitido para este curso.</p>
            ) : (
              certificates.map((certificate) => (
                <article key={certificate.id}>
                  <div>
                    <strong>{certificate.student_name}</strong>
                    <span>
                      {new Date(certificate.issued_at).toLocaleDateString("pt-BR")} ·{" "}
                      {certificate.revoked_at ? "Revogado" : "Válido"}
                    </span>
                  </div>
                  <Link
                    className="text-link"
                    to="/certificados/$id"
                    params={{ id: certificate.id }}
                  >
                    Consultar
                  </Link>
                  {!certificate.revoked_at && (
                    <button
                      type="button"
                      className="text-link"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          !window.confirm(
                            "Revogar este certificado? A verificação pública passará a informar que ele foi revogado.",
                          )
                        )
                          return;
                        setBusy(true);
                        try {
                          const result = await getSupabase().rpc("revoke_course_certificate", {
                            p_id: certificate.id,
                          });
                          if (result.error) throw result.error;
                          await load();
                          setMessage("Certificado revogado.");
                        } catch {
                          setMessage("Não foi possível revogar.");
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Revogar
                    </button>
                  )}
                </article>
              ))
            )}
          </section>
        </>
      )}
    </section>
  );
}
export function TeacherManager({ onChanged }: { onChanged?: () => Promise<void> }) {
  const [teachers, setTeachers] = useState<Array<{ id: string; email: string }>>([]);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const result = await getSupabase().rpc("list_teachers");
    if (result.error) throw result.error;
    setTeachers(z.array(z.object({ id: z.uuid(), email: z.email() })).parse(result.data));
  }, []);
  useEffect(() => {
    void load().catch(() => setMessage("Não foi possível consultar professores."));
  }, [load]);
  const change = async (target: string, enabled: boolean) => {
    setBusy(true);
    setMessage("");
    try {
      const result = await getSupabase().rpc("manage_teacher", {
        p_email: target,
        p_enabled: enabled,
      });
      if (result.error) throw result.error;
      await load();
      await onChanged?.();
      setMessage(
        enabled
          ? "Professor autorizado. Ele pode entrar em /gestao para criar e gerenciar seus próprios cursos."
          : "Permissão de professor removida.",
      );
    } catch {
      setMessage(
        "Não foi possível alterar. O professor precisa ter uma conta BASE com e-mail confirmado.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="academy-teacher-management">
      <h2>Professores da BASE</h2>
      <p>
        Somente administradores gerais concedem essa permissão. Professores gerenciam os próprios
        cursos e não recebem acesso administrativo geral.
      </p>
      <form
        className="mt-5 flex flex-wrap gap-4 items-end"
        onSubmit={(event) => {
          event.preventDefault();
          void change(email, true);
        }}
      >
        <label className="grow">
          E-mail da conta BASE já confirmada
          <input
            className="form-input"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <button className="editorial-button" disabled={busy}>
          Autorizar professor
        </button>
      </form>
      <p role="status">{message}</p>
      {teachers.map((teacher) => (
        <div className="academy-teacher-row" key={teacher.id}>
          <span>{teacher.email}</span>
          <button
            className="text-link"
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Remover apenas a permissão de professor desta conta?"))
                void change(teacher.email, false);
            }}
          >
            Remover permissão
          </button>
        </div>
      ))}
    </section>
  );
}
