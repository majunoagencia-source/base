import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
import {
  defaultPortalSettings,
  portalSettingsSchema,
  showcaseSchema,
  portalImages,
  safePortalImage,
  safePortalLink,
} from "@/lib/portal";
import type { Showcase } from "@/lib/portal";
const blank: Omit<Showcase, "id"> = {
  kind: "course",
  slug: "",
  title: "",
  subtitle: "",
  description: "",
  image: "/base/course.jpg",
  href: "",
  position: 0,
  published: false,
  demonstration: true,
  hours: 0,
  price_cents: 0,
  location: "",
};
const names = {
  slide: "Destaques da capa",
  course: "Cards de cursos",
  product: "Produtos afiliados",
  professional: "Chefs e cozinheiros",
};
export function PortalStudio() {
  const { user, roles } = useAuth();
  const allowed = roles.some((r) => r === "admin" || r === "superadmin");
  const [items, setItems] = useState<Showcase[]>([]),
    [settings, setSettings] = useState(defaultPortalSettings),
    [form, setForm] = useState(blank),
    [id, setId] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false);
  const feedback = useRef<HTMLParagraphElement>(null);
  const load = async () => {
    const client = getSupabase();
    const [entries, config] = await Promise.all([
      client.from("portal_showcase").select("*").order("position"),
      client.from("portal_settings").select("*").eq("id", true).single(),
    ]);
    if (entries.error || config.error) throw new Error("Não foi possível carregar a home.");
    setItems(z.array(showcaseSchema).parse(entries.data));
    setSettings(portalSettingsSchema.parse(config.data));
    setLoaded(true);
  };
  useEffect(() => {
    if (allowed)
      void load().catch(() =>
        setMessage("Não foi possível carregar a home. Recarregue para tentar novamente."),
      );
  }, [allowed]);
  useEffect(() => {
    if (message) feedback.current?.focus();
  }, [message]);
  if (!allowed) return null;
  const text = (
    key: "title" | "slug" | "subtitle" | "description" | "href" | "location",
    label: string,
  ) => (
    <label>
      {label}
      {key === "description" ? (
        <textarea
          className="form-input"
          maxLength={4000}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        />
      ) : (
        <input
          className="form-input"
          required={key === "title" || key === "slug"}
          maxLength={key === "href" ? 1500 : 180}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        />
      )}
    </label>
  );
  return (
    <section className="portal-studio" id="home-e-vitrine">
      <header>
        <p className="eyebrow">SUA BASE, DO SEU JEITO</p>
        <h2>Home, vitrine e profissionais</h2>
        <p>
          Edite a capa, os cards, a seleção de produtos e os perfis sem alterar o código. Cursos e
          aulas continuam no editor abaixo.
        </p>
        <a href="/" target="_blank" rel="noreferrer" className="text-link">
          Ver a home publicada ↗
        </a>
      </header>
      <p role="status" ref={feedback} tabIndex={-1}>
        {message}
      </p>
      {!loaded ? (
        <p>Carregando a curadoria…</p>
      ) : (
        <div className="portal-studio-grid">
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setMessage("");
              try {
                const data = portalSettingsSchema.parse(settings);
                const result = await getSupabase()
                  .from("portal_settings")
                  .update(data)
                  .eq("id", true)
                  .select("id")
                  .single();
                if (result.error) throw result.error;
                setMessage("Identidade e seções salvas. Abra ou atualize a home para conferir.");
              } catch {
                setMessage(
                  "Não foi possível salvar as configurações. Confira suas permissões e os campos.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <h3>Identidade e seções</h3>
            <label>
              Paleta da home
              <select
                className="form-input"
                value={settings.tone}
                onChange={(e) =>
                  setSettings({ ...settings, tone: e.target.value as typeof settings.tone })
                }
              >
                <option value="paprika">Paprica · coral, amarelo e berinjela</option>
                <option value="berry">Frutas vermelhas · rosa e oliva</option>
                <option value="sunshine">Sol da cozinha · amarelo e terracota</option>
              </select>
            </label>
            {(["headline", "intro", "courses_title", "recipes_title", "shop_title"] as const).map(
              (key, i) => (
                <label key={key}>
                  {
                    [
                      "Chamada principal",
                      "Apresentação",
                      "Título dos cursos",
                      "Título das receitas",
                      "Título da seleção",
                    ][i]
                  }
                  <input
                    className="form-input"
                    value={settings[key]}
                    maxLength={key === "intro" ? 400 : 120}
                    onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                  />
                </label>
              ),
            )}
            {(
              [
                "show_courses",
                "show_recipes",
                "show_shop",
                "show_professionals",
                "autoplay",
              ] as const
            ).map((key, i) => (
              <label className="portal-studio-check" key={key}>
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })}
                />
                {
                  [
                    "Exibir cursos",
                    "Exibir receitas",
                    "Exibir seleção",
                    "Exibir profissionais",
                    "Avançar destaques automaticamente",
                  ][i]
                }
              </label>
            ))}
            <button className="editorial-button" disabled={busy}>
              Salvar identidade e seções
            </button>
          </form>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setMessage("");
              try {
                const parsed = showcaseSchema.parse({ ...form, id: id || crypto.randomUUID() });
                if (safePortalImage(form.image) !== form.image)
                  throw new Error("Use uma imagem da galeria ou enviada ao Storage da BASE.");
                if (form.href && !safePortalLink(form.href, form.kind === "product"))
                  throw new Error(
                    form.kind === "product"
                      ? "Use link HTTPS do Mercado Livre ou meli.la."
                      : "Use caminho interno, por exemplo /cursos/nome-do-curso.",
                  );
                if (form.kind === "product" && !form.demonstration && form.published && !form.href)
                  throw new Error("Cadastre o link de afiliado antes de publicar uma oferta real.");
                const client = getSupabase();
                const result = id
                  ? await client
                      .from("portal_showcase")
                      .update(parsed)
                      .eq("id", id)
                      .select("id")
                      .single()
                  : await client.from("portal_showcase").insert(parsed).select("id").single();
                if (result.error) throw result.error;
                await load();
                setId(parsed.id);
                setMessage("Item salvo. Sua ordem e publicação já podem ser conferidas na home.");
              } catch (error) {
                setMessage(
                  error instanceof z.ZodError
                    ? "Confira título, slug e limites dos campos."
                    : error instanceof Error
                      ? error.message
                      : "Não foi possível salvar o item.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <h3>Gerenciar a curadoria</h3>
            <label>
              Tipo
              <select
                className="form-input"
                value={form.kind}
                onChange={(e) => {
                  setId("");
                  setForm({ ...blank, kind: e.target.value as Showcase["kind"] });
                }}
              >
                {Object.entries(names).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Editar item
              <select
                className="form-input"
                value={id}
                onChange={(e) => {
                  setId(e.target.value);
                  const item = items.find((i) => i.id === e.target.value);
                  setForm(item ?? { ...blank, kind: form.kind });
                }}
              >
                <option value="">Novo item</option>
                {items
                  .filter((i) => i.kind === form.kind)
                  .map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.title}
                      {i.published ? " · publicado" : " · rascunho"}
                    </option>
                  ))}
              </select>
            </label>
            {text("title", "Título / nome")}
            {text("slug", "Slug (letras minúsculas, números e hífens)")}
            {text("subtitle", "Categoria / professor / profissão")}
            {text("description", "Descrição / biografia")}
            {text("location", "Cidade / região (opcional)")}
            {text(
              "href",
              form.kind === "product"
                ? "Link de afiliado Mercado Livre (HTTPS)"
                : "Destino interno (opcional)",
            )}
            <label>
              Imagem da galeria
              <select
                className="form-input"
                value={form.image.startsWith("/base/") ? form.image : ""}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
              >
                <option value="" disabled>
                  Imagem personalizada enviada
                </option>
                {portalImages.map((name) => (
                  <option key={name} value={"/base/" + name + ".jpg"}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <img
              className="portal-studio-preview"
              src={safePortalImage(form.image)}
              alt="Prévia da imagem do item"
            />
            <label>
              Enviar fotografia própria (JPEG, PNG ou WebP, até 5 MB)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !user) return;
                  setBusy(true);
                  try {
                    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
                    const sig = new TextDecoder().decode(bytes);
                    const ext =
                      bytes[0] === 255 && bytes[1] === 216
                        ? "jpg"
                        : bytes[0] === 137 && sig.slice(1, 4) === "PNG"
                          ? "png"
                          : sig.startsWith("RIFF") && sig.slice(8, 12) === "WEBP"
                            ? "webp"
                            : null;
                    if (!ext || file.size > 5 * 1024 * 1024)
                      throw new Error("Use JPEG, PNG ou WebP real, com até 5 MB.");
                    const path = "portal/" + user.id + "/" + crypto.randomUUID() + "." + ext;
                    const result = await getSupabase()
                      .storage.from("base-media")
                      .upload(path, file, {
                        contentType: ext === "jpg" ? "image/jpeg" : "image/" + ext,
                        upsert: false,
                      });
                    if (result.error) throw result.error;
                    setForm((f) => ({
                      ...f,
                      image: getSupabase().storage.from("base-media").getPublicUrl(path).data
                        .publicUrl,
                    }));
                    setMessage(
                      "Imagem enviada. Salve o item para aplicar. Envie apenas fotos próprias ou autorizadas.",
                    );
                  } catch (error) {
                    setMessage(error instanceof Error ? error.message : "Falha no envio.");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
            <label>
              Ordem de exibição
              <input
                className="form-input"
                type="number"
                min="0"
                max="999"
                value={form.position}
                onChange={(e) => setForm({ ...form, position: Number(e.target.value) })}
              />
            </label>
            {form.kind === "course" && (
              <>
                <label>
                  Carga horária (horas)
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    max="1000"
                    value={form.hours}
                    onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })}
                  />
                </label>
                <label>
                  Preço de referência (R$)
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price_cents / 100}
                    onChange={(e) =>
                      setForm({ ...form, price_cents: Math.round(Number(e.target.value) * 100) })
                    }
                  />
                </label>
              </>
            )}
            <label className="portal-studio-check">
              <input
                type="checkbox"
                checked={form.demonstration}
                onChange={(e) => setForm({ ...form, demonstration: e.target.checked })}
              />
              Conteúdo demonstrativo / imagem ilustrativa
            </label>
            <label className="portal-studio-check">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              Publicado na vitrine
            </label>
            <p>
              Desmarque demonstração somente com conteúdo real e autorização de uso. Não invente
              avaliações. Para retirar um item, desmarque publicado e salve.
            </p>
            <button className="editorial-button" disabled={busy}>
              Salvar item da curadoria
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
