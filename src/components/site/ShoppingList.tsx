import { useEffect, useState } from "react";
import { z } from "zod";
import type { Recipe } from "@/content/types";
import { makeShoppingList, parseSelections } from "@/lib/kitchen";
import type { ShoppingItem } from "@/lib/kitchen";
import { useAuth } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import { formatQuantity } from "@/lib/scale";

const itemSchema = z.object({
  name: z.string().max(200),
  quantity: z.number().nullable(),
  unit: z.string().max(30),
  checked: z.boolean(),
});
const listSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  items: z.array(itemSchema).max(500),
});
export function ShoppingList({
  initialRecipes,
  recipes,
}: {
  initialRecipes: string;
  recipes: Array<Recipe>;
}) {
  const { user } = useAuth();
  const [selection, setSelection] = useState(initialRecipes);
  const [items, setItems] = useState<Array<ShoppingItem>>(() =>
    makeShoppingList(parseSelections(initialRecipes, recipes), recipes),
  );
  const [name, setName] = useState("Minha lista de compras");
  const [saved, setSaved] = useState<Array<z.infer<typeof listSchema>>>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (initialRecipes) {
      setItems(makeShoppingList(parseSelections(initialRecipes, recipes), recipes));
      return;
    }
    try {
      const raw = localStorage.getItem("base-shopping-v1");
      if (raw) {
        setItems(z.array(itemSchema).parse(JSON.parse(raw)));
      }
    } catch {
      setMessage("Não foi possível recuperar a lista deste navegador.");
    }
  }, [initialRecipes, recipes]);
  useEffect(() => {
    let active = true;
    setSaved([]);
    if (user) {
      void getSupabase()
        .from("shopping_lists")
        .select("id,name,items")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false })
        .limit(30)
        .then(({ data, error }) => {
          if (active) {
            if (error) {
              setMessage("Não foi possível carregar suas listas salvas.");
            } else {
              setSaved(z.array(listSchema).parse(data));
            }
          }
        });
    }
    return () => {
      active = false;
    };
  }, [user]);
  function change(value: Array<ShoppingItem>) {
    setItems(value);
    try {
      localStorage.setItem("base-shopping-v1", JSON.stringify(value));
    } catch {
      setMessage("O navegador não permitiu salvar a lista local.");
    }
  }
  return (
    <main className="editorial-wrap section-space">
      <p className="eyebrow text-terracotta-strong">Organizar antes de cozinhar</p>
      <h1 className="mt-3 text-5xl text-forest">Lista de compras</h1>
      <p className="mt-5 max-w-2xl text-muted-foreground">
        Agrupe ingredientes de receitas com unidades compatíveis. Gramas e mililitros não são
        somados entre si. Listas locais ficam neste navegador; membros podem salvar na conta.
      </p>
      <form
        className="mt-8 max-w-2xl space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const values = parseSelections(selection, recipes);
          if (values.length === 0) {
            setMessage("Escolha ao menos uma receita válida.");
            return;
          }
          change(makeShoppingList(values, recipes));
          setMessage("Lista gerada com as porções selecionadas.");
        }}
      >
        <label className="block">
          Receitas e porções
          <input
            className="form-input"
            value={selection}
            onChange={(e) => {
              setSelection(e.target.value);
            }}
            maxLength={4000}
            placeholder="pao-de-queijo-de-polvilho-escaldado:4"
          />
        </label>
        <p className="text-sm text-muted-foreground">
          Formato: slug:porções,slug:porções. De 1 a 24 porções por receita; até 20 receitas.
        </p>
        <div className="flex flex-wrap gap-3">
          {recipes.map((r) => (
            <button
              type="button"
              className="text-link"
              key={r.slug}
              onClick={() => {
                setSelection((value) =>
                  [value, `${r.slug}:${r.baseServings}`].filter(Boolean).join(","),
                );
              }}
            >
              Adicionar {r.title}
            </button>
          ))}
        </div>
        <button className="editorial-button">Gerar lista</button>
      </form>
      <p role="status" className="mt-5 text-sm">
        {message}
      </p>
      <div className="mt-8 grid gap-12 lg:grid-cols-2">
        <section>
          <h2 className="text-3xl">Minha seleção</h2>
          {items.length === 0 && <p className="mt-4">Nenhuma lista selecionada.</p>}
          <ul className="mt-5 divide-y divide-border">
            {items.map((item, index) => (
              <li key={`${item.name}:${item.unit}`}>
                <label className="flex gap-4 py-4">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => {
                      change(
                        items.map((i, n) =>
                          n === index ? { ...i, checked: e.target.checked } : i,
                        ),
                      );
                    }}
                  />
                  <span className={item.checked ? "line-through opacity-60" : ""}>
                    {formatQuantity(item.quantity, item.unit)} {item.name}
                    {item.quantity === null ? " · conforme necessário" : ""}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {items.length > 0 && (
            <>
              <label className="mt-6 block">
                Nome da lista
                <input
                  required
                  className="form-input"
                  maxLength={120}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                  }}
                />
              </label>
              <div className="mt-5 flex flex-wrap gap-5">
                <button
                  className="text-link"
                  type="button"
                  onClick={() => {
                    change(items);
                    setMessage("Lista salva neste navegador.");
                  }}
                >
                  Salvar neste navegador
                </button>
                <button
                  className="text-link"
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                >
                  Imprimir lista
                </button>
                {user && (
                  <button
                    className="editorial-button"
                    type="button"
                    disabled={busy || !name.trim()}
                    onClick={async () => {
                      setBusy(true);
                      const { data, error } = await getSupabase()
                        .from("shopping_lists")
                        .insert({ owner_id: user.id, name: name.trim(), items })
                        .select("id,name,items")
                        .single();
                      if (error) {
                        setMessage("Não foi possível salvar a lista na conta.");
                      } else {
                        setSaved((values) => [listSchema.parse(data), ...values]);
                        setMessage("Lista salva na sua conta.");
                      }
                      setBusy(false);
                    }}
                  >
                    Salvar cópia na conta
                  </button>
                )}
              </div>
            </>
          )}
        </section>
        {user && (
          <section>
            <h2 className="text-3xl">Minhas listas salvas</h2>
            {saved.length === 0 && <p className="mt-4">Nenhuma lista salva na conta.</p>}
            <ul className="mt-5 divide-y divide-border">
              {saved.map((list) => (
                <li key={list.id} className="py-5">
                  <h3 className="text-2xl">{list.name}</h3>
                  <div className="mt-3 flex gap-5">
                    <button
                      className="text-link"
                      onClick={() => {
                        change(list.items);
                        setName(list.name);
                        setMessage(
                          "Lista carregada. Para guardar as alterações na conta, salve uma nova cópia.",
                        );
                      }}
                    >
                      Abrir lista
                    </button>
                    <button
                      className="text-link"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        const { error } = await getSupabase()
                          .from("shopping_lists")
                          .delete()
                          .eq("id", list.id)
                          .eq("owner_id", user.id);
                        if (error) {
                          setMessage("Não foi possível remover a lista.");
                        } else {
                          setSaved((v) => v.filter((l) => l.id !== list.id));
                        }
                        setBusy(false);
                      }}
                    >
                      Remover lista
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
