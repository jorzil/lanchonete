"use client"

import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { MENU } from "@/lib/data"
import { BOWL_BUILDER } from "@/lib/bowls"
import {
  fetchDisabledIngredients,
  patchDisabledIngredients,
  ingKey,
  type IngredientCategory,
} from "@/lib/ingredients-availability"
import { Check, X, Loader2 } from "lucide-react"

interface Group {
  /** Único na tela: a categoria "bowl" se repete em vários grupos de salada. */
  id: string
  category: IngredientCategory
  title: string
  emoji: string
  items: { key: string; name: string }[]
}

const SUB_GROUPS: Group[] = [
  { id: "bread",  category: "bread",  title: "Pães",    emoji: "🍞", items: MENU.breads.map((b) => ({ key: b.key, name: b.name })) },
  { id: "meat",   category: "meat",   title: "Carnes",  emoji: "🥩", items: MENU.meats.map((m) => ({ key: m.key, name: m.name })) },
  { id: "cheese", category: "cheese", title: "Queijos", emoji: "🧀", items: MENU.cheeses.map((c) => ({ key: c.key, name: c.name })) },
  { id: "salad",  category: "salad",  title: "Saladas", emoji: "🥗", items: MENU.salads.filter((s) => s.key !== "salada-completa").map((s) => ({ key: s.key, name: s.name })) },
  { id: "sauce",  category: "sauce",  title: "Molhos",  emoji: "🥫", items: MENU.sauces.map((s) => ({ key: s.key, name: s.name })) },
  { id: "extra",  category: "extra",  title: "Adicionais (Turbinar)", emoji: "⚡", items: MENU.extras.map((e) => ({ key: e.key, name: e.name })) },
]

const BOWL_EMOJIS: Record<string, string> = {
  base: "🥬",
  ingredientes: "🥕",
  proteina: "🍗",
  molho: "🥫",
  turbine: "⚡",
}

/**
 * Os grupos da salada saem do próprio cardápio do montador.
 *
 * Assim, quando um ingrediente novo entrar no bowl, ele aparece aqui sozinho —
 * não existe uma segunda lista para esquecer de atualizar.
 */
const BOWL_GROUPS: Group[] = BOWL_BUILDER.grupos.map((g) => ({
  id: `bowl-${g.id}`,
  category: "bowl",
  title: g.resumo ?? g.nome,
  emoji: BOWL_EMOJIS[g.id] ?? "🥗",
  // A chave carrega o grupo: "batata rústica" existe nos ingredientes e nos
  // adicionais, e desligar uma não pode desligar a outra.
  items: g.opcoes.map((o) => ({ key: `${g.id}:${o.id}`, name: o.nome })),
}))

const ABAS = [
  { id: "sub" as const, label: "Monte Seu Sub", emoji: "🥖", groups: SUB_GROUPS },
  { id: "salada" as const, label: "Monte Sua Salada", emoji: "🥗", groups: BOWL_GROUPS },
]

export default function DisponibilidadePage() {
  const [disabled, setDisabled] = useState<Set<string>>(new Set())
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [aba, setAba] = useState<"sub" | "salada">("sub")

  useEffect(() => {
    fetchDisabledIngredients().then((set) => {
      setDisabled(set)
      setLoaded(true)
    })
  }, [])

  async function toggle(category: IngredientCategory, key: string) {
    const id = ingKey(category, key)
    const next = new Set(disabled)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setDisabled(next)
    setSaving(true)
    await patchDisabledIngredients([...next])
    setSaving(false)
  }

  const disabledCount = disabled.size

  /** Quantos itens desta aba estão desligados — mostrado na própria aba. */
  function offNaAba(groups: Group[]): number {
    return groups.reduce(
      (n, g) => n + g.items.filter((i) => disabled.has(ingKey(g.category, i.key))).length,
      0,
    )
  }

  const abaAtual = ABAS.find((a) => a.id === aba) ?? ABAS[0]

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Disponibilidade de Ingredientes</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Desative um ingrediente para que ele fique indisponível nos montadores
            do cardápio. Útil quando um item acaba no estoque.
          </p>
        </div>
        {saving && (
          <span className="flex items-center gap-1.5 text-xs text-gray-400 shrink-0">
            <Loader2 size={13} className="animate-spin" /> Salvando…
          </span>
        )}
      </div>

      {disabledCount > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          <strong>{disabledCount}</strong> ingrediente{disabledCount > 1 ? "s" : ""} indisponível{disabledCount > 1 ? "is" : ""} no momento.
        </div>
      )}

      {/* Abas: cada montador tem a sua lista */}
      <div className="flex gap-2">
        {ABAS.map((a) => {
          const off = offNaAba(a.groups)
          const ativa = a.id === aba
          return (
            <button
              key={a.id}
              onClick={() => setAba(a.id)}
              className={cn(
                "flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition-all",
                ativa
                  ? "border-brand bg-orange-50 text-brand"
                  : "border-gray-200 bg-white text-gray-600 hover:border-gray-300",
              )}
            >
              <span className="text-base">{a.emoji}</span>
              {a.label}
              {off > 0 && (
                <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{off}</span>
              )}
            </button>
          )
        })}
      </div>

      {!loaded ? (
        <div className="flex items-center justify-center py-20 text-gray-400 text-sm">
          <Loader2 size={16} className="animate-spin mr-2" /> Carregando…
        </div>
      ) : (
        <div className="space-y-5">
          {abaAtual.groups.map((group) => (
            <Card key={group.id} className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xl">{group.emoji}</span>
                <h2 className="font-bold text-gray-900">{group.title}</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const id = ingKey(group.category, item.key)
                  const isOff = disabled.has(id)
                  return (
                    <button
                      key={item.key}
                      onClick={() => toggle(group.category, item.key)}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all",
                        isOff
                          ? "border-red-200 bg-red-50"
                          : "border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50"
                      )}
                    >
                      <span className={cn("text-sm font-semibold", isOff ? "text-red-400 line-through" : "text-gray-800")}>
                        {item.name}
                      </span>
                      <span
                        className={cn(
                          "flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-full shrink-0",
                          isOff ? "bg-red-500 text-white" : "bg-emerald-500 text-white"
                        )}
                      >
                        {isOff ? <><X size={11} /> Indisponível</> : <><Check size={11} /> Disponível</>}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
