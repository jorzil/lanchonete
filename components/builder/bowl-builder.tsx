'use client'

import { useMemo, useState } from 'react'
import { X, Plus, Minus, Check, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useCart } from '@/contexts/cart-context'
import { formatCurrency, effectivePrice, type Product } from '@/lib/store'
import { bowlIngKey } from '@/lib/ingredients-availability'
import { useIngredientsCatalog } from '@/lib/ingredients-catalog'
import { toast } from 'sonner'
import {
  type BowlEscolhas, type BowlGroup,
  filtrarBowlConfig, precoBowl, gruposPendentes, alternarOpcao, removerOpcao,
  quantidadeEscolhida, montarBowlPedido, nomeDoBowl,
} from '@/lib/bowls'

/**
 * Grupos que a salada pronta ainda deixa escolher.
 *
 * Ela já vem montada: base, ingredientes e proteína são da receita. O que
 * sobra para o cliente é o potinho de molho que acompanha e o que ele quiser
 * acrescentar por cima.
 */
const GRUPOS_DA_PRONTA = ['molho', 'turbine']

/** Emoji por grupo, usado quando a opção não tem um próprio. */
const GRUPO_EMOJIS: Record<string, string> = {
  base: '🥬',
  ingredientes: '🥕',
  proteina: '🍗',
  molho: '🥫',
  turbine: '⚡',
}

/** Emoji por opção — o cliente reconhece o ingrediente antes de ler o nome. */
const OPCAO_EMOJIS: Record<string, string> = {
  'alface-americana': '🥬', 'alface-roxa': '🥬', 'rucula': '🌿', 'mix-folhas': '🥗',
  'tomate-cereja': '🍅', 'cenoura': '🥕', 'brocolis': '🥦', 'pepino': '🥒',
  'milho': '🌽', 'manga': '🥭', 'cebola-roxa': '🧅', 'batata-rustica': '🥔',
  'beterraba': '🍠', 'grao-de-bico': '🫘',
  'frango-grelhado': '🍗', 'frango-empanado': '🍗', 'tilapia-grelhada': '🐟', 'salmao-grelhado': '🐟',
  'mostarda-mel': '🍯', 'ervas': '🌿', 'pesto': '🌿', 'queijo': '🧀', 'barbecue': '🍖', 'ranch': '🥛',
  'add-molho-mostarda': '🍯', 'add-molho-ervas': '🌿', 'add-molho-pesto': '🌿', 'add-molho-queijo': '🧀',
  'add-palmito': '🎋', 'add-batata-rustica': '🥔', 'add-mandioca': '🥔', 'add-provolone': '🧀',
  'add-ovo-codorna': '🥚', 'add-penne': '🍝', 'add-chips-batata-doce': '🍠',
  'add-parmesao': '🧀', 'add-castanhas': '🥜',
}

/** Degradê do quadradinho do emoji, por grupo. */
const GRUPO_GRADIENTES: Record<string, string> = {
  base: 'from-lime-100 to-green-100',
  ingredientes: 'from-emerald-100 to-lime-100',
  proteina: 'from-orange-100 to-amber-100',
  molho: 'from-yellow-100 to-orange-100',
  turbine: 'from-amber-100 to-yellow-100',
}

interface Step {
  id: number
  title: string
  emoji: string
  grupo: BowlGroup | null
  required: boolean
}

/**
 * Montador de salada — do zero ou em cima de uma salada pronta.
 *
 * Mesma cara e mesmo caminho do "Monte Seu Sub": um passo por etapa, trilha de
 * progresso no topo, resumo do pedido ao lado e total sempre à vista. Quem já
 * montou um sub aqui não precisa aprender uma tela nova para montar a salada.
 *
 * Os passos saem dos GRUPOS do cardápio, não de uma lista fixa: a composição da
 * salada muda de estação, e a tela tem de acompanhar sem reescrever o fluxo.
 * Com `product`, a mesma tela serve à salada pronta — só com os passos que
 * ainda são escolha do cliente.
 */
export function BowlBuilder({ open, onClose, product }: {
  open: boolean
  onClose: () => void
  product?: Product | null
}) {
  const { addItem, openCart } = useCart()
  const [escolhas, setEscolhas] = useState<BowlEscolhas>({})
  const [observacao, setObservacao] = useState('')
  const [step, setStep] = useState(1)
  const [errors, setErrors] = useState<Record<number, boolean>>({})

  // Cardápio com o que a loja editou no admin; o que ela desligou some daqui.
  const { bowl, disabled } = useIngredientsCatalog()

  const cfg = useMemo(() => {
    const base = product
      ? {
          precoBase: effectivePrice(product),
          grupos: bowl.grupos.filter((g) => GRUPOS_DA_PRONTA.includes(g.id)),
        }
      : bowl
    return filtrarBowlConfig(base, (g, o) => disabled.has(bowlIngKey(g, o)))
  }, [bowl, disabled, product])

  const steps: Step[] = useMemo(() => {
    const grupos: Step[] = cfg.grupos.map((g, i) => ({
      id: i + 1,
      title: g.resumo ?? g.nome,
      emoji: GRUPO_EMOJIS[g.id] ?? '🥗',
      grupo: g,
      required: g.min > 0,
    }))
    return [...grupos, { id: grupos.length + 1, title: 'Observação', emoji: '📝', grupo: null, required: false }]
  }, [cfg])

  // Um grupo pode sumir enquanto a tela está aberta (acabou no estoque): o
  // passo atual não pode ficar apontando para fora da lista.
  const stepAtual = Math.min(step, steps.length)
  const atual = steps[stepAtual - 1]

  const total = useMemo(() => precoBowl(cfg, escolhas), [cfg, escolhas])
  const pendentes = useMemo(() => gruposPendentes(cfg, escolhas), [cfg, escolhas])

  const previewLines = useMemo(() => {
    const linhas: { emoji: string; label: string; sub?: string }[] = []
    for (const g of cfg.grupos) {
      const ids = escolhas[g.id] ?? []
      const contagem = new Map<string, number>()
      for (const id of ids) contagem.set(id, (contagem.get(id) ?? 0) + 1)
      for (const [id, n] of contagem) {
        const o = g.opcoes.find((x) => x.id === id)
        if (!o) continue
        linhas.push({
          emoji: OPCAO_EMOJIS[o.id] ?? GRUPO_EMOJIS[g.id] ?? '🥗',
          label: n > 1 ? `${o.nome} ×${n}` : o.nome,
          sub: o.preco > 0 ? `+${formatCurrency(o.preco * n)}` : 'Incluso',
        })
      }
    }
    if (observacao.trim()) linhas.push({ emoji: '📝', label: observacao.trim() })
    return linhas
  }, [cfg, escolhas, observacao])

  const isStepValid = (s: number): boolean => {
    const g = steps[s - 1]?.grupo
    if (!g) return true
    return (escolhas[g.id]?.length ?? 0) >= g.min
  }

  const handleClose = () => {
    setEscolhas({})
    setObservacao('')
    setStep(1)
    setErrors({})
    onClose()
  }

  const handleNext = () => {
    if (!isStepValid(stepAtual)) {
      setErrors((prev) => ({ ...prev, [stepAtual]: true }))
      return
    }
    setErrors((prev) => ({ ...prev, [stepAtual]: false }))
    setStep(stepAtual + 1)
  }

  const handleBack = () => setStep(Math.max(1, stepAtual - 1))

  const handleAddToCart = () => {
    if (pendentes.length > 0) {
      // Volta para o primeiro passo que falta em vez de só reclamar no rodapé.
      const faltando = steps.find((s) => s.grupo && pendentes.includes(s.grupo.nome))
      if (faltando) {
        setErrors({ [faltando.id]: true })
        setStep(faltando.id)
      }
      return
    }

    const pedido = montarBowlPedido(cfg, product?.id ?? 'bowl-montado', escolhas, observacao)
    const nome = product ? product.name : nomeDoBowl(pedido)
    addItem({
      productId: product?.id ?? 'bowl-montado',
      name: nome,
      price: total,
      quantity: 1,
      bowl: pedido,
      notes: observacao.trim() || undefined,
      image: product?.image || '🥗',
    })
    toast.success('Salada adicionada ao carrinho!', {
      description: `${nome} — ${formatCurrency(total)}`,
    })
    handleClose()
    openCart()
  }

  const clicar = (g: BowlGroup, opcaoId: string) => {
    setEscolhas((prev) => alternarOpcao(g, prev, opcaoId))
    setErrors((e) => ({ ...e, [stepAtual]: false }))
  }

  const hasError = errors[stepAtual]
  const grupo = atual?.grupo ?? null
  const escolhidos = grupo ? (escolhas[grupo.id]?.length ?? 0) : 0
  const cheio = grupo ? grupo.tipo === 'varios' && escolhidos >= grupo.max : false

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden max-h-[96vh] flex flex-col rounded-2xl border-0 shadow-2xl bg-white">

        {/* ── Header ── */}
        <DialogHeader className="px-5 pt-5 pb-4 shrink-0 bg-white border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <DialogTitle className="text-gray-900 text-lg font-black flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-lime-50 flex items-center justify-center text-xl shrink-0">🥗</div>
              <div>
                <div className="leading-tight">{product ? product.name : 'Monte Sua Salada'}</div>
                <div className="text-[11px] font-normal text-gray-400 leading-tight mt-0.5">
                  {product ? 'Escolha o molho e turbine' : 'Bowl de salada'} · {formatCurrency(total)}
                </div>
              </div>
            </DialogTitle>
            <button
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 transition-all flex items-center justify-center text-gray-500"
              aria-label="Fechar"
            >
              <X size={15} />
            </button>
          </div>

          {/* Trilha de passos */}
          <div className="flex items-center gap-0 overflow-x-auto scrollbar-hide">
            {steps.map((s, i) => {
              const done = stepAtual > s.id
              const current = stepAtual === s.id
              const hasErr = errors[s.id]
              return (
                <div key={s.id} className="flex items-center flex-1 min-w-0">
                  <button
                    onClick={() => done && setStep(s.id)}
                    className={`flex flex-col items-center gap-1 flex-1 min-w-0 transition-all ${done ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black border-2 transition-all ${
                      hasErr
                        ? 'bg-red-500 border-red-500 text-white'
                        : done
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : current
                        ? 'bg-brand border-brand text-white'
                        : 'bg-gray-100 border-gray-200 text-gray-400'
                    }`}>
                      {hasErr ? <AlertCircle size={12} /> : done ? <Check size={12} /> : s.emoji}
                    </div>
                    <span className={`text-[10px] font-semibold hidden sm:block transition-colors truncate max-w-full ${
                      current ? 'text-brand' : done ? 'text-emerald-600' : 'text-gray-300'
                    }`}>{s.title}</span>
                  </button>
                  {i < steps.length - 1 && (
                    <div
                      className="h-0.5 flex-1 mx-1 transition-colors"
                      style={{ backgroundColor: i < stepAtual - 1 ? '#6ee7b7' : '#f3f4f6' }}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </DialogHeader>

        {/* ── Body ── */}
        <div className="flex-1 overflow-hidden flex min-h-0">

          <div className="flex-1 overflow-y-auto p-5" key={stepAtual}>
            <div className="mb-5 flex items-center gap-3">
              <span className="text-2xl">{atual?.emoji}</span>
              <div className="min-w-0">
                <h2 className="text-lg font-black text-gray-900 leading-tight">
                  {grupo ? grupo.nome : 'Observação'}
                </h2>
                <p className="text-[12px] text-gray-400 leading-tight mt-0.5">
                  {grupo
                    ? `${grupo.descricao ?? ''}${grupo.min > 0 ? ' — obrigatório' : ''}`.trim()
                    : 'Algum detalhe especial? Escreva aqui'}
                </p>
              </div>
              {atual && !atual.required && (
                <span className="ml-auto text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">opcional</span>
              )}
            </div>

            {hasError && grupo && (
              <div className="mb-4 flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <AlertCircle size={15} className="text-red-500 shrink-0" />
                <p className="text-red-700 text-sm font-semibold">
                  Falta escolher: {grupo.nome}
                  {grupo.min > 1 ? ` (mínimo ${grupo.min})` : ''}.
                </p>
              </div>
            )}

            {/* ── Passo de grupo ── */}
            {grupo && (
              <div className="space-y-3">
                {/* Quantas escolhas já foram feitas */}
                {grupo.tipo === 'varios' && grupo.max <= 6 && (
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-bold text-gray-500">
                      {escolhidos} de {grupo.max} {grupo.max > 1 ? 'escolhidos' : 'escolhido'}
                    </p>
                    <div className="flex gap-1">
                      {Array.from({ length: grupo.max }).map((_, i) => (
                        <div
                          key={i}
                          className={`w-6 h-1.5 rounded-full transition-colors ${i < escolhidos ? 'bg-emerald-500' : 'bg-gray-200'}`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Pular grupo opcional */}
                {grupo.min === 0 && !grupo.permiteRepetir && (
                  <button
                    onClick={() => setEscolhas((p) => ({ ...p, [grupo.id]: [] }))}
                    className={`w-full p-4 rounded-2xl border-2 text-left flex items-center gap-4 transition-all active:scale-[0.99] hover:scale-[1.01] ${
                      escolhidos === 0
                        ? 'border-gray-400 bg-gray-50 shadow-md ring-1 ring-gray-300'
                        : 'border-dashed border-gray-200 bg-white hover:border-gray-400/60'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center text-3xl shadow-sm shrink-0">🚫</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-black text-gray-700 text-base leading-tight">
                        Sem {(grupo.resumo ?? grupo.nome).toLowerCase()}
                      </div>
                      <div className="text-gray-400 text-xs mt-1">Pular esta etapa</div>
                    </div>
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      escolhidos === 0 ? 'bg-gray-500 border-gray-500 shadow-md' : 'border-gray-300'
                    }`}>
                      {escolhidos === 0 && <Check size={13} className="text-white" />}
                    </div>
                  </button>
                )}

                {grupo.opcoes.map((opcao) => {
                  const qtd = quantidadeEscolhida(escolhas, grupo.id, opcao.id)
                  const selected = qtd > 0
                  const emoji = OPCAO_EMOJIS[opcao.id] ?? GRUPO_EMOJIS[grupo.id] ?? '🥗'
                  const grad = GRUPO_GRADIENTES[grupo.id] ?? 'from-lime-100 to-green-100'
                  const bloqueado = !selected && cheio

                  // Grupo que repete ganha contador de mais/menos; os outros
                  // são marcar/desmarcar, como no sub.
                  if (grupo.permiteRepetir) {
                    return (
                      <div
                        key={opcao.id}
                        className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all ${
                          selected ? 'border-brand bg-orange-50 shadow-md ring-1 ring-brand/15' : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center text-2xl shrink-0`}>
                          {emoji}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-black text-gray-900 text-sm leading-tight">{opcao.nome}</p>
                          <p className={`font-bold text-xs mt-0.5 ${opcao.preco > 0 ? 'text-brand' : 'text-emerald-600'}`}>
                            {opcao.preco > 0 ? `+${formatCurrency(opcao.preco)} cada` : 'Incluso'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => setEscolhas((p) => removerOpcao(grupo, p, opcao.id))}
                            disabled={qtd === 0}
                            aria-label={`Tirar ${opcao.nome}`}
                            className="w-8 h-8 rounded-full border-2 border-gray-200 flex items-center justify-center text-gray-500 hover:border-brand hover:text-brand disabled:opacity-30 transition-all"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="w-5 text-center font-black text-gray-900 text-base">{qtd}</span>
                          <button
                            onClick={() => clicar(grupo, opcao.id)}
                            disabled={cheio}
                            aria-label={`Adicionar ${opcao.nome}`}
                            className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-white hover:bg-brand-hover disabled:opacity-30 transition-all"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    )
                  }

                  return (
                    <button
                      key={opcao.id}
                      onClick={() => !bloqueado && clicar(grupo, opcao.id)}
                      disabled={bloqueado}
                      className={`w-full p-4 rounded-2xl border-2 text-left flex items-center gap-4 transition-all ${
                        bloqueado
                          ? 'border-gray-100 bg-gray-50 opacity-40 cursor-not-allowed'
                          : selected
                          ? 'border-brand bg-orange-50 shadow-md ring-1 ring-brand/15 active:scale-[0.99]'
                          : 'border-gray-200 bg-white hover:border-brand/40 hover:shadow-sm active:scale-[0.99] hover:scale-[1.01]'
                      }`}
                    >
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${grad} flex items-center justify-center text-3xl shadow-sm shrink-0`}>
                        {emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-black text-gray-900 text-base leading-tight">{opcao.nome}</div>
                        <div className={`text-xs mt-1 font-semibold ${opcao.preco > 0 ? 'text-brand' : 'text-emerald-600'}`}>
                          {opcao.preco > 0 ? `+ ${formatCurrency(opcao.preco)}` : 'Incluso'}
                        </div>
                      </div>
                      <div className={`w-6 h-6 ${grupo.tipo === 'unico' ? 'rounded-full' : 'rounded-md'} border-2 flex items-center justify-center shrink-0 transition-all ${
                        selected ? 'bg-brand border-brand shadow-md' : 'border-gray-300'
                      }`}>
                        {selected && <Check size={13} className="text-white" />}
                      </div>
                    </button>
                  )
                })}

                {cheio && (
                  <div className="mt-4 p-3 bg-brand/5 border border-brand/20 rounded-xl flex items-center gap-2">
                    <span className="text-base">✅</span>
                    <p className="text-sm font-bold text-brand">
                      Limite de {grupo.max} {(grupo.resumo ?? grupo.nome).toLowerCase()} atingido!
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ── Passo da observação ── */}
            {!grupo && (
              <div className="space-y-4">
                <textarea
                  id="obs-bowl"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Ex: molho à parte, sem cebola, salada bem gelada..."
                  rows={5}
                  maxLength={300}
                  className="w-full rounded-2xl border-2 border-gray-200 focus:border-brand outline-none p-4 text-gray-800 text-sm placeholder:text-gray-300 resize-none transition-colors"
                />
                <p className="text-right text-xs text-gray-300">{observacao.length}/300</p>
                {!observacao && (
                  <p className="text-center text-sm text-gray-400 mt-4">
                    Sem observações? Tudo bem — clique em <strong>Adicionar</strong>.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ── Resumo lateral ── */}
          <div className="hidden lg:flex w-52 shrink-0 border-l border-gray-100 flex-col bg-gray-50">
            <div className="px-4 py-3 border-b border-gray-100">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.15em]">Sua salada</p>
            </div>

            <div className="flex-1 p-3 overflow-y-auto">
              {previewLines.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-8">
                  <div className="text-4xl mb-2 opacity-20">🥗</div>
                  <p className="text-gray-300 text-xs font-medium">
                    {product ? 'Escolha o molho' : 'Monte sua salada'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {previewLines.map((line, i) => (
                    <div key={i} className="flex items-start gap-2 bg-white rounded-lg px-2.5 py-2 border border-gray-100">
                      <span className="text-sm leading-none mt-0.5">{line.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <span className="text-gray-700 text-xs font-semibold leading-tight block">{line.label}</span>
                        {line.sub && (
                          <span className={`text-[10px] font-bold ${line.sub === 'Incluso' ? 'text-emerald-600' : 'text-brand'}`}>
                            {line.sub}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-gray-100 bg-white">
              <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-0.5">Total</p>
              <p className="text-brand font-black text-2xl leading-none tabular-nums">{formatCurrency(total)}</p>
            </div>
          </div>
        </div>

        {/* ── Faixa de preço no celular ── */}
        <div className="lg:hidden flex items-center justify-between px-5 py-2 bg-gray-50 border-t border-gray-100">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide max-w-[60%]">
            {previewLines.slice(0, 4).map((l, i) => (
              <span key={i} className="text-base leading-none shrink-0">{l.emoji}</span>
            ))}
            {previewLines.length > 4 && (
              <span className="text-[10px] text-gray-400 font-bold shrink-0">+{previewLines.length - 4}</span>
            )}
          </div>
          <div className="text-right shrink-0">
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Total</p>
            <p className="text-brand font-black text-lg leading-none tabular-nums">{formatCurrency(total)}</p>
          </div>
        </div>

        {/* ── Rodapé ── */}
        <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between bg-white shrink-0 gap-3">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={stepAtual === 1}
            className="rounded-full border-2 border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50 font-bold h-11 px-5 flex items-center gap-1.5 disabled:opacity-30 transition-all"
          >
            <ChevronLeft size={16} />
            Voltar
          </Button>

          <div className="text-center shrink-0 min-w-0">
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest leading-none">
              {stepAtual} de {steps.length}
            </p>
            <p className="text-gray-900 font-black text-sm leading-tight mt-0.5 truncate">{atual?.title}</p>
          </div>

          {stepAtual < steps.length ? (
            <Button
              onClick={handleNext}
              className="rounded-full bg-brand hover:bg-brand-hover text-white font-black h-11 px-6 flex items-center gap-1.5 shadow-sm transition-all"
            >
              Próximo <ChevronRight size={16} />
            </Button>
          ) : (
            <Button
              onClick={handleAddToCart}
              className="rounded-full bg-brand hover:bg-brand-hover text-white font-black h-11 px-6 shadow-sm transition-all"
            >
              Adicionar 🛒
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
