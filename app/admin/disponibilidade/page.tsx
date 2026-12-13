"use client"

import { useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { formatCurrency } from "@/lib/data"
import {
  useIngredientsCatalog, salvarCatalogo, chaveItem, grupoBowl, chaveDoNome,
  type IngredientsConfig, type IngredienteNovo,
} from "@/lib/ingredients-catalog"
import { Check, X, Loader2, Pencil, Trash2, Plus, RotateCcw } from "lucide-react"
import { toast } from "sonner"

/** Que preços um grupo tem — muda o formulário e o que aparece na lista. */
type FormaDePreco = "nenhum" | "molho" | "extra" | "bowl"

interface ItemDoGrupo {
  key: string
  nome: string
  descricao?: string
  emoji?: string
  preco?: number
  preco15?: number
  preco30?: number
  /** Criado no admin (dá para apagar de vez) ou veio do cardápio do código. */
  criado: boolean
}

interface Grupo {
  id: string
  titulo: string
  emoji: string
  aba: "sub" | "salada"
  preco: FormaDePreco
  /** Texto de ajuda do formulário, quando o grupo precisa de um. */
  dica?: string
  itens: ItemDoGrupo[]
}

const GRUPOS_SUB: { id: string; titulo: string; emoji: string; preco: FormaDePreco; dica?: string }[] = [
  { id: "bread", titulo: "Pães", emoji: "🍞", preco: "nenhum" },
  { id: "meat", titulo: "Carnes", emoji: "🥩", preco: "nenhum" },
  { id: "cheese", titulo: "Queijos", emoji: "🧀", preco: "nenhum", dica: "O 1º queijo é incluso; os outros têm preço fixo por tamanho." },
  { id: "salad", titulo: "Saladas", emoji: "🥗", preco: "nenhum" },
  { id: "sauce", titulo: "Molhos", emoji: "🥫", preco: "molho", dica: "Os primeiros molhos são cortesia. O preço vale a partir daí." },
  { id: "extra", titulo: "Adicionais (Turbinar)", emoji: "⚡", preco: "extra" },
]

const BOWL_EMOJIS: Record<string, string> = {
  base: "🥬", ingredientes: "🥕", proteina: "🍗", molho: "🥫", turbine: "⚡",
}

/** Lê "3,50" ou "3.5"; vazio vira indefinido para não gravar zero sem querer. */
function lerPreco(texto: string): number | undefined {
  const limpo = texto.trim().replace(/\s/g, "").replace(",", ".")
  if (limpo === "") return undefined
  const n = Number(limpo)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

const precoTexto = (v?: number) => (v === undefined ? "" : String(v).replace(".", ","))

export default function DisponibilidadePage() {
  const { cfg, menu, bowl, carregado, aplicar } = useIngredientsCatalog()
  const [aba, setAba] = useState<"sub" | "salada">("sub")
  const [salvando, setSalvando] = useState(false)

  // Formulário de novo item / edição.
  const [form, setForm] = useState<null | {
    grupo: Grupo
    item?: ItemDoGrupo
    nome: string
    descricao: string
    emoji: string
    preco: string
    preco15: string
    preco30: string
  }>(null)

  const grupos: Grupo[] = useMemo(() => {
    const criados = (g: string) => new Set((cfg.novos[g] ?? []).map((n) => n.key))

    const doSub: Grupo[] = GRUPOS_SUB.map((g) => {
      const novos = criados(g.id)
      const lista =
        g.id === "bread" ? menu.breads.map((b) => ({ key: b.key, nome: b.name, descricao: b.description, emoji: b.emoji }))
        : g.id === "meat" ? menu.meats.map((m) => ({ key: m.key, nome: m.name, descricao: m.description, emoji: m.emoji }))
        : g.id === "cheese" ? menu.cheeses.map((c) => ({ key: c.key, nome: c.name }))
        : g.id === "salad" ? menu.salads.filter((s) => s.key !== "salada-completa").map((s) => ({ key: s.key, nome: s.name }))
        : g.id === "sauce" ? menu.sauces.map((s) => ({ key: s.key, nome: s.name, preco: s.price ?? menu.saucePrice }))
        : menu.extras.map((e) => ({ key: e.key, nome: e.name, preco15: e.price15cm, preco30: e.price30cm }))
      return { ...g, aba: "sub" as const, itens: lista.map((i) => ({ ...i, criado: novos.has(i.key) })) }
    })

    // Os grupos da salada saem do próprio cardápio do montador: ingrediente
    // novo aparece aqui sozinho, sem uma segunda lista para desatualizar.
    const daSalada: Grupo[] = bowl.grupos.map((g) => {
      const id = grupoBowl(g.id)
      const novos = criados(id)
      return {
        id,
        titulo: g.resumo ?? g.nome,
        emoji: BOWL_EMOJIS[g.id] ?? "🥗",
        aba: "salada" as const,
        preco: "bowl" as const,
        dica: "Preço zero = já incluso no valor da salada.",
        itens: g.opcoes.map((o) => ({ key: o.id, nome: o.nome, preco: o.preco, criado: novos.has(o.id) })),
      }
    })

    return [...doSub, ...daSalada]
  }, [cfg, menu, bowl])

  const daAba = grupos.filter((g) => g.aba === aba)

  /** Itens que a loja tirou do cardápio — ficam guardados para poder voltar. */
  const removidos = useMemo(() => {
    const titulos = new Map(grupos.map((g) => [g.id, g.titulo]))
    return Object.entries(cfg.edicoes)
      .filter(([, e]) => e.removido)
      .map(([chave, e]) => {
        const i = chave.lastIndexOf(":")
        const grupo = chave.slice(0, i)
        return { chave, grupo, key: chave.slice(i + 1), nome: e.nome, titulo: titulos.get(grupo) }
      })
      .filter((r) => (aba === "salada" ? r.grupo.startsWith("bowl:") : !r.grupo.startsWith("bowl:")))
  }, [cfg, grupos, aba])

  async function salvar(proxima: IngredientsConfig, mensagem?: string) {
    aplicar(proxima)
    setSalvando(true)
    const salvo = await salvarCatalogo(proxima)
    setSalvando(false)
    aplicar(salvo)
    if (mensagem) toast.success(mensagem)
    return salvo
  }

  function alternar(grupo: Grupo, item: ItemDoGrupo) {
    const chave = chaveItem(grupo.id, item.key)
    const lista = new Set(cfg.disabled)
    if (lista.has(chave)) lista.delete(chave)
    else lista.add(chave)
    salvar({ ...cfg, disabled: [...lista] })
  }

  function abrirNovo(grupo: Grupo) {
    setForm({ grupo, nome: "", descricao: "", emoji: "", preco: "", preco15: "", preco30: "" })
  }

  function abrirEdicao(grupo: Grupo, item: ItemDoGrupo) {
    setForm({
      grupo, item,
      nome: item.nome,
      descricao: item.descricao ?? "",
      emoji: item.emoji ?? "",
      preco: precoTexto(item.preco),
      preco15: precoTexto(item.preco15),
      preco30: precoTexto(item.preco30),
    })
  }

  function salvarForm() {
    if (!form) return
    const nome = form.nome.trim()
    if (!nome) { toast.error("Dê um nome ao item."); return }

    const { grupo, item } = form
    const precoNum = lerPreco(form.preco)
    const preco15 = lerPreco(form.preco15)
    const preco30 = lerPreco(form.preco30)
    if (grupo.preco === "extra" && preco15 === undefined && preco30 === undefined) {
      toast.error("Informe o preço do adicional.")
      return
    }

    const novos = { ...cfg.novos }
    const edicoes = { ...cfg.edicoes }

    if (!item) {
      // Item novo: a chave sai do nome e vai junto do pedido, então não pode
      // repetir nem mudar depois.
      const usadas = grupo.itens.map((i) => i.key)
      const key = chaveDoNome(nome, usadas)
      const criado: IngredienteNovo = { key, nome }
      if (form.descricao.trim()) criado.descricao = form.descricao.trim()
      if (form.emoji.trim()) criado.emoji = form.emoji.trim()
      if (grupo.preco === "molho" || grupo.preco === "bowl") criado.preco = precoNum ?? 0
      if (grupo.preco === "extra") { criado.preco15 = preco15 ?? 0; criado.preco30 = preco30 ?? preco15 ?? 0 }
      novos[grupo.id] = [...(novos[grupo.id] ?? []), criado]
      setForm(null)
      salvar({ ...cfg, novos }, `${nome} entrou no cardápio.`)
      return
    }

    if (item.criado) {
      novos[grupo.id] = (novos[grupo.id] ?? []).map((n) => {
        if (n.key !== item.key) return n
        const atualizado: IngredienteNovo = { ...n, nome }
        atualizado.descricao = form.descricao.trim() || undefined
        atualizado.emoji = form.emoji.trim() || undefined
        if (grupo.preco === "molho" || grupo.preco === "bowl") atualizado.preco = precoNum ?? 0
        if (grupo.preco === "extra") { atualizado.preco15 = preco15 ?? 0; atualizado.preco30 = preco30 ?? preco15 ?? 0 }
        return atualizado
      })
      setForm(null)
      salvar({ ...cfg, novos }, "Item atualizado.")
      return
    }

    // Item do cardápio do código: guarda só o que mudou.
    const chave = chaveItem(grupo.id, item.key)
    const edicao = { ...(edicoes[chave] ?? {}), nome }
    if (grupo.id === "bread" || grupo.id === "meat") {
      edicao.descricao = form.descricao
      if (form.emoji.trim()) edicao.emoji = form.emoji.trim()
    }
    if (grupo.preco === "molho" || grupo.preco === "bowl") edicao.preco = precoNum ?? 0
    if (grupo.preco === "extra") {
      if (preco15 !== undefined) edicao.preco15 = preco15
      if (preco30 !== undefined) edicao.preco30 = preco30
    }
    edicoes[chave] = edicao
    setForm(null)
    salvar({ ...cfg, edicoes }, "Item atualizado.")
  }

  function remover(grupo: Grupo, item: ItemDoGrupo) {
    const onde = grupo.aba === "salada" ? "da salada" : "do sub"
    if (!confirm(`Tirar "${item.nome}" ${onde}? Ele some do cardápio para o cliente.`)) return
    const chave = chaveItem(grupo.id, item.key)
    const disabled = cfg.disabled.filter((d) => d !== chave)

    if (item.criado) {
      const novos = { ...cfg.novos, [grupo.id]: (cfg.novos[grupo.id] ?? []).filter((n) => n.key !== item.key) }
      const edicoes = { ...cfg.edicoes }
      delete edicoes[chave]
      salvar({ disabled, edicoes, novos }, `${item.nome} foi apagado.`)
      return
    }
    // Item do código não dá para apagar: fica marcado como removido, e é isso
    // que permite devolvê-lo depois.
    const edicoes = { ...cfg.edicoes, [chave]: { ...(cfg.edicoes[chave] ?? {}), removido: true } }
    salvar({ ...cfg, disabled, edicoes }, `${item.nome} saiu do cardápio.`)
  }

  function restaurar(chave: string) {
    const edicoes = { ...cfg.edicoes }
    const { removido, ...resto } = edicoes[chave] ?? {}
    void removido
    if (Object.keys(resto).length) edicoes[chave] = resto
    else delete edicoes[chave]
    salvar({ ...cfg, edicoes }, "Item devolvido ao cardápio.")
  }

  const indisponiveis = cfg.disabled.length

  function contarOff(lista: Grupo[]): number {
    return lista.reduce(
      (n, g) => n + g.itens.filter((i) => cfg.disabled.includes(chaveItem(g.id, i.key))).length,
      0,
    )
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ingredientes do Cardápio</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Desative um ingrediente quando ele acabar, ou adicione, renomeie e tire
            itens do cardápio. O site é atualizado na hora.
          </p>
        </div>
        {salvando && (
          <span className="flex items-center gap-1.5 text-xs text-gray-400 shrink-0">
            <Loader2 size={13} className="animate-spin" /> Salvando…
          </span>
        )}
      </div>

      {indisponiveis > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          <strong>{indisponiveis}</strong> ingrediente{indisponiveis > 1 ? "s" : ""} indisponível
          {indisponiveis > 1 ? "is" : ""} no momento.
        </div>
      )}

      {/* Abas: cada montador tem a sua lista */}
      <div className="flex gap-2">
        {([
          { id: "sub" as const, label: "Monte Seu Sub", emoji: "🥖" },
          { id: "salada" as const, label: "Monte Sua Salada", emoji: "🥗" },
        ]).map((a) => {
          const off = contarOff(grupos.filter((g) => g.aba === a.id))
          const ativa = a.id === aba
          return (
            <button
              key={a.id}
              onClick={() => setAba(a.id)}
              className={cn(
                "flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition-all",
                ativa ? "border-brand bg-orange-50 text-brand" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300",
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

      {!carregado ? (
        <div className="flex items-center justify-center py-20 text-gray-400 text-sm">
          <Loader2 size={16} className="animate-spin mr-2" /> Carregando…
        </div>
      ) : (
        <div className="space-y-5">
          {daAba.map((grupo) => (
            <Card key={grupo.id} className="p-5">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xl">{grupo.emoji}</span>
                <h2 className="font-bold text-gray-900">{grupo.titulo}</h2>
                <button
                  onClick={() => abrirNovo(grupo)}
                  className="ml-auto flex items-center gap-1 rounded-lg border-2 border-brand/30 px-2.5 py-1.5 text-[12px] font-bold text-brand hover:bg-orange-50 transition-colors"
                >
                  <Plus size={13} /> Adicionar
                </button>
              </div>
              {grupo.dica && <p className="text-[12px] text-gray-400 mb-3">{grupo.dica}</p>}
              {!grupo.dica && <div className="mb-3" />}

              {grupo.itens.length === 0 ? (
                <p className="text-sm text-gray-400 py-3">Nenhum item neste grupo.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {grupo.itens.map((item) => {
                    const chave = chaveItem(grupo.id, item.key)
                    const off = cfg.disabled.includes(chave)
                    return (
                      <div
                        key={item.key}
                        className={cn(
                          "flex items-center gap-2 rounded-xl border-2 pl-3 pr-2 py-2 transition-all",
                          off ? "border-red-200 bg-red-50" : "border-emerald-200 bg-emerald-50/50",
                        )}
                      >
                        <button
                          onClick={() => alternar(grupo, item)}
                          title={off ? "Marcar como disponível" : "Marcar como indisponível"}
                          className="flex flex-1 min-w-0 items-center gap-2 text-left"
                        >
                          <span className={cn("truncate text-sm font-semibold", off ? "text-red-400 line-through" : "text-gray-800")}>
                            {item.nome}
                          </span>
                          {grupo.preco === "bowl" && (item.preco ?? 0) > 0 && (
                            <span className="shrink-0 text-[11px] font-bold text-brand">+{formatCurrency(item.preco!)}</span>
                          )}
                          {grupo.preco === "molho" && (
                            <span className="shrink-0 text-[11px] font-bold text-brand">{formatCurrency(item.preco ?? 0)}</span>
                          )}
                          {grupo.preco === "extra" && (
                            <span className="shrink-0 text-[11px] font-bold text-brand">
                              {formatCurrency(item.preco15 ?? 0)}/{formatCurrency(item.preco30 ?? 0)}
                            </span>
                          )}
                          {item.criado && (
                            <span className="shrink-0 rounded-full bg-blue-100 px-1.5 py-0.5 text-[9px] font-bold text-blue-600">novo</span>
                          )}
                        </button>
                        {/* Só o estado ruim ganha palavra: é o que a pessoa
                            precisa enxergar de longe na correria. */}
                        <span
                          onClick={() => alternar(grupo, item)}
                          title={off ? "Marcar como disponível" : "Marcar como indisponível"}
                          className={cn(
                            "flex cursor-pointer shrink-0 items-center gap-1 rounded-full text-white",
                            off ? "bg-red-500 px-2 py-0.5 text-[10px] font-bold" : "bg-emerald-500 p-1",
                          )}
                        >
                          {off ? <><X size={10} /> Indisponível</> : <Check size={11} />}
                        </span>
                        <button
                          onClick={() => abrirEdicao(grupo, item)}
                          aria-label={`Editar ${item.nome}`}
                          className="shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-white hover:text-gray-700"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => remover(grupo, item)}
                          aria-label={`Remover ${item.nome}`}
                          className="shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-white hover:text-red-600"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          ))}

          {removidos.length > 0 && (
            <Card className="p-5">
              <h2 className="font-bold text-gray-900 mb-1">Itens tirados do cardápio</h2>
              <p className="text-[12px] text-gray-400 mb-3">
                Eles não aparecem para o cliente. Dá para devolver quando quiser.
              </p>
              <div className="flex flex-wrap gap-2">
                {removidos.map((r) => (
                  <button
                    key={r.chave}
                    onClick={() => restaurar(r.chave)}
                    className="flex items-center gap-1.5 rounded-xl border-2 border-gray-200 px-3 py-2 text-sm text-gray-500 hover:border-emerald-300 hover:text-emerald-700 transition-colors"
                  >
                    <RotateCcw size={13} />
                    {r.nome ?? r.key}
                    {r.titulo && <span className="text-[11px] text-gray-300">· {r.titulo}</span>}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ── Formulário ── */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setForm(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold text-gray-900">
                  {form.item ? "Editar item" : "Novo item"}
                </h3>
                <p className="text-[12px] text-gray-400">{form.grupo.emoji} {form.grupo.titulo}</p>
              </div>
              <button onClick={() => setForm(null)} aria-label="Fechar" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="text-[12px] font-bold text-gray-600">Nome</span>
                <input
                  autoFocus
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex: Picanha grelhada"
                  className="mt-1 w-full rounded-xl border-2 border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand"
                />
              </label>

              {(form.grupo.id === "bread" || form.grupo.id === "meat") && (
                <>
                  <label className="block">
                    <span className="text-[12px] font-bold text-gray-600">Descrição</span>
                    <input
                      value={form.descricao}
                      onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                      placeholder="Aparece embaixo do nome, no site"
                      className="mt-1 w-full rounded-xl border-2 border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12px] font-bold text-gray-600">Emoji</span>
                    <input
                      value={form.emoji}
                      onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                      placeholder="🥩"
                      className="mt-1 w-24 rounded-xl border-2 border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand"
                    />
                  </label>
                </>
              )}

              {(form.grupo.preco === "molho" || form.grupo.preco === "bowl") && (
                <label className="block">
                  <span className="text-[12px] font-bold text-gray-600">
                    {form.grupo.preco === "bowl" ? "Preço (0 = incluso)" : "Preço do molho extra"}
                  </span>
                  <input
                    inputMode="decimal"
                    value={form.preco}
                    onChange={(e) => setForm({ ...form, preco: e.target.value })}
                    placeholder="0,00"
                    className="mt-1 w-32 rounded-xl border-2 border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                </label>
              )}

              {form.grupo.preco === "extra" && (
                <div className="flex gap-3">
                  <label className="block">
                    <span className="text-[12px] font-bold text-gray-600">Preço no 15cm</span>
                    <input
                      inputMode="decimal"
                      value={form.preco15}
                      onChange={(e) => setForm({ ...form, preco15: e.target.value })}
                      placeholder="5,00"
                      className="mt-1 w-32 rounded-xl border-2 border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12px] font-bold text-gray-600">Preço no 30cm</span>
                    <input
                      inputMode="decimal"
                      value={form.preco30}
                      onChange={(e) => setForm({ ...form, preco30: e.target.value })}
                      placeholder="8,00"
                      className="mt-1 w-32 rounded-xl border-2 border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand"
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setForm(null)}
                className="rounded-xl border-2 border-gray-200 px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={salvarForm}
                className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-hover"
              >
                {form.item ? "Salvar" : "Adicionar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
