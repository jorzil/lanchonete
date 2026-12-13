'use client'

import { useMemo, useState } from 'react'
import { X, Plus, Minus, Check, ShoppingBag } from 'lucide-react'
import { useCart } from '@/contexts/cart-context'
import { formatCurrency } from '@/lib/store'
import {
  BOWL_BUILDER, type BowlEscolhas, type BowlGroup,
  precoBowl, gruposPendentes, alternarOpcao, removerOpcao,
  quantidadeEscolhida, montarBowlPedido, nomeDoBowl,
} from '@/lib/bowls'

/**
 * Montador de salada.
 *
 * Tudo numa rolagem só, sem passos: a lista de opções é curta e quem monta
 * salada quer ver o que está escolhendo de uma vez. O total fica fixo no
 * rodapé, porque o preço muda a cada toque e esconder isso gera surpresa no
 * carrinho.
 */
export function BowlBuilder({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addItem, openCart } = useCart()
  const [escolhas, setEscolhas] = useState<BowlEscolhas>({})
  const [observacao, setObservacao] = useState('')
  const [tentouFechar, setTentouFechar] = useState(false)

  const cfg = BOWL_BUILDER
  const total = useMemo(() => precoBowl(cfg, escolhas), [cfg, escolhas])
  const pendentes = useMemo(() => gruposPendentes(cfg, escolhas), [cfg, escolhas])

  if (!open) return null

  function adicionar() {
    if (pendentes.length > 0) {
      setTentouFechar(true)
      // Leva a pessoa ao grupo que falta em vez de só reclamar no rodapé.
      document.getElementById(`grupo-${cfg.grupos.find((g) => pendentes.includes(g.nome))?.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const bowl = montarBowlPedido(cfg, 'bowl-montado', escolhas, observacao)
    addItem({
      productId: 'bowl-montado',
      name: nomeDoBowl(bowl),
      price: total,
      quantity: 1,
      bowl,
      notes: observacao.trim() || undefined,
      image: '🥗',
    })
    setEscolhas({})
    setObservacao('')
    setTentouFechar(false)
    onClose()
    openCart()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 sm:items-center">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <header className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-black text-gray-900">Monte sua salada 🥗</h2>
            <p className="text-xs text-gray-500">
              A partir de {formatCurrency(cfg.precoBase)} · escolha do seu jeito
            </p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cfg.grupos.map((g) => (
            <Grupo
              key={g.id}
              grupo={g}
              escolhas={escolhas}
              faltando={tentouFechar && pendentes.includes(g.nome)}
              onEscolher={(id) => setEscolhas((e) => alternarOpcao(g, e, id))}
              onRemover={(id) => setEscolhas((e) => removerOpcao(g, e, id))}
            />
          ))}

          <div className="mt-5">
            <label htmlFor="obs-bowl" className="mb-1 block text-sm font-bold text-gray-900">
              Alguma observação?
            </label>
            <textarea
              id="obs-bowl"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value.slice(0, 200))}
              rows={2}
              placeholder="Ex: molho à parte, sem cebola"
              className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand"
            />
          </div>
        </div>

        <footer className="border-t border-gray-100 px-5 py-4">
          {tentouFechar && pendentes.length > 0 && (
            <p role="alert" className="mb-2 text-center text-xs font-semibold text-red-500">
              Falta escolher: {pendentes.join(', ')}
            </p>
          )}
          <button
            onClick={adicionar}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-brand text-base font-black uppercase tracking-wide text-white shadow-lg shadow-brand/25 transition-all hover:bg-brand-hover active:scale-[0.98]"
          >
            <ShoppingBag size={18} />
            Adicionar · {formatCurrency(total)}
          </button>
        </footer>
      </div>
    </div>
  )
}

function Grupo({
  grupo, escolhas, faltando, onEscolher, onRemover,
}: {
  grupo: BowlGroup
  escolhas: BowlEscolhas
  faltando: boolean
  onEscolher: (id: string) => void
  onRemover: (id: string) => void
}) {
  const usados = escolhas[grupo.id]?.length ?? 0
  const cheio = grupo.tipo === 'varios' && usados >= grupo.max

  return (
    <section id={`grupo-${grupo.id}`} className="mb-6 scroll-mt-4">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-gray-900">{grupo.nome}</h3>
          {grupo.descricao && <p className="text-[11px] text-gray-500">{grupo.descricao}</p>}
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
          faltando ? 'bg-red-100 text-red-600'
            : grupo.min > 0 ? 'bg-brand/10 text-brand'
            : 'bg-gray-100 text-gray-500'
        }`}>
          {grupo.min > 0 ? 'Obrigatório' : 'Opcional'}
          {grupo.tipo === 'varios' && grupo.max < 20 ? ` · ${usados}/${grupo.max}` : ''}
        </span>
      </div>

      <div className="space-y-1.5">
        {grupo.opcoes.filter((o) => o.ativo !== false).map((o) => {
          const qtd = quantidadeEscolhida(escolhas, grupo.id, o.id)
          const marcado = qtd > 0
          // Grupo cheio não bloqueia o que já foi escolhido: a pessoa ainda
          // precisa poder desmarcar para trocar.
          const bloqueado = cheio && !marcado
          return (
            <div
              key={o.id}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                marcado ? 'border-brand bg-brand/5' : bloqueado ? 'border-gray-100 opacity-45' : 'border-gray-200'
              }`}
            >
              <button
                type="button"
                disabled={bloqueado}
                onClick={() => onEscolher(o.id)}
                aria-pressed={marcado}
                className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-not-allowed"
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 ${
                  grupo.tipo === 'unico' ? 'rounded-full' : 'rounded-md'
                } ${marcado ? 'border-brand bg-brand text-white' : 'border-gray-300'}`}>
                  {marcado && <Check size={13} strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-gray-800">{o.nome}</span>
                {o.preco > 0 && (
                  <span className="shrink-0 text-xs font-bold text-brand">+ {formatCurrency(o.preco)}</span>
                )}
              </button>

              {/* Só os grupos que repetem ganham contador: nos demais, um
                  "1" fixo ao lado de cada item seria ruído. */}
              {grupo.permiteRepetir && marcado && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRemover(o.id)}
                    aria-label={`Tirar um ${o.nome}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="w-4 text-center text-sm font-bold tabular-nums text-gray-900">{qtd}</span>
                  <button
                    type="button"
                    disabled={cheio}
                    onClick={() => onEscolher(o.id)}
                    aria-label={`Adicionar mais um ${o.nome}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/10 text-brand hover:bg-brand/20 disabled:opacity-40"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
