'use client'

// ============================================================================
// Catálogo de ingredientes editável pela loja.
//
// O cardápio base continua no código (MENU e BOWL_BUILDER). O que a loja muda
// no admin vira um REMENDO por cima: renomear, mudar preço, tirar do cardápio
// ou criar um item novo. Guardar só a diferença, e não o cardápio inteiro,
// tem duas vantagens: se o banco estiver fora do ar o site ainda abre com o
// cardápio de sempre, e uma receita nova que entre no código aparece para
// todo mundo sem precisar mexer no que a loja já editou.
// ============================================================================

import { useEffect, useMemo, useState } from 'react'
import {
  MENU, registrarNomesIngredientes,
  type BreadOption, type MeatOption, type CheeseOption,
  type SaladOption, type SauceOption, type ExtraOption,
} from '@/lib/data'
import { BOWL_BUILDER, type BowlConfig } from '@/lib/bowls'

/** Grupos do montador de sub. Os da salada são `bowl:<id do grupo>`. */
export type GrupoSub = 'bread' | 'meat' | 'cheese' | 'salad' | 'sauce' | 'extra'

export interface IngredienteEdicao {
  nome?: string
  descricao?: string
  emoji?: string
  /** Molho do sub (cobrado além da cota grátis) e opções da salada. */
  preco?: number
  /** Adicional do sub: preço em cada tamanho. */
  preco15?: number
  preco30?: number
  /** Tirado do cardápio de vez — diferente de "acabou hoje". */
  removido?: boolean
}

export interface IngredienteNovo {
  key: string
  nome: string
  descricao?: string
  emoji?: string
  preco?: number
  preco15?: number
  preco30?: number
}

export interface IngredientsConfig {
  /** Chaves indisponíveis no momento (`meat:carne-suprema`). */
  disabled: string[]
  /** Chave completa → o que foi editado nela. */
  edicoes: Record<string, IngredienteEdicao>
  /** Grupo → itens criados no admin. */
  novos: Record<string, IngredienteNovo[]>
  updatedAt?: string
}

export const CONFIG_VAZIA: IngredientsConfig = { disabled: [], edicoes: {}, novos: {} }

/** Chave completa de um item, a mesma usada na lista de indisponíveis. */
export function chaveItem(grupo: string, key: string): string {
  return `${grupo}:${key}`
}

/** Grupo de uma opção da salada, para montar a chave. */
export function grupoBowl(grupoId: string): string {
  return `bowl:${grupoId}`
}

/**
 * Transforma um nome digitado em chave de item.
 *
 * A chave vai parar dentro de pedidos antigos, então não pode ter acento nem
 * espaço: é ela que liga o pedido de ontem ao ingrediente de hoje.
 */
export function chaveDoNome(nome: string, existentes: string[] = []): string {
  const base = nome
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'item'
  if (!existentes.includes(base)) return base
  let i = 2
  while (existentes.includes(`${base}-${i}`)) i++
  return `${base}-${i}`
}

function normalizar(bruto: unknown): IngredientsConfig {
  const c = (bruto ?? {}) as Partial<IngredientsConfig>
  return {
    disabled: Array.isArray(c.disabled) ? c.disabled.filter((x): x is string => typeof x === 'string') : [],
    edicoes: c.edicoes && typeof c.edicoes === 'object' ? c.edicoes : {},
    novos: c.novos && typeof c.novos === 'object' ? c.novos : {},
    updatedAt: c.updatedAt,
  }
}

// ─── Aplicar o remendo ───────────────────────────────────────────────────────

function editar<T extends { key: string; name: string }>(
  itens: T[],
  grupo: string,
  cfg: IngredientsConfig,
  campos: (e: IngredienteEdicao) => Partial<T>,
): T[] {
  const saida: T[] = []
  for (const item of itens) {
    const e = cfg.edicoes[chaveItem(grupo, item.key)]
    if (e?.removido) continue
    saida.push(e ? { ...item, ...(e.nome ? { name: e.nome } : {}), ...campos(e) } : item)
  }
  return saida
}

function criados(grupo: string, cfg: IngredientsConfig): IngredienteNovo[] {
  return (cfg.novos[grupo] ?? []).filter((n) => !cfg.edicoes[chaveItem(grupo, n.key)]?.removido)
}

/** MENU com as edições da loja aplicadas. */
export function menuComEdicoes(cfg: IngredientsConfig): typeof MENU {
  const breads: BreadOption[] = [
    ...editar(MENU.breads, 'bread', cfg, (e) => ({
      ...(e.descricao !== undefined ? { description: e.descricao } : {}),
      ...(e.emoji ? { emoji: e.emoji } : {}),
    })),
    ...criados('bread', cfg).map((n) => ({
      key: n.key, name: n.nome, description: n.descricao ?? '', emoji: n.emoji || '🍞',
    })),
  ]
  const meats: MeatOption[] = [
    ...editar(MENU.meats, 'meat', cfg, (e) => ({
      ...(e.descricao !== undefined ? { description: e.descricao } : {}),
      ...(e.emoji ? { emoji: e.emoji } : {}),
    })),
    ...criados('meat', cfg).map((n) => ({
      key: n.key, name: n.nome, description: n.descricao ?? '', emoji: n.emoji || '🥩',
    })),
  ]
  const cheeses: CheeseOption[] = [
    ...editar(MENU.cheeses, 'cheese', cfg, () => ({})),
    ...criados('cheese', cfg).map((n) => ({ key: n.key, name: n.nome })),
  ]
  const salads: SaladOption[] = [
    ...editar(MENU.salads, 'salad', cfg, () => ({})),
    ...criados('salad', cfg).map((n) => ({ key: n.key, name: n.nome })),
  ]
  const sauces: SauceOption[] = [
    ...editar(MENU.sauces, 'sauce', cfg, (e) => (e.preco !== undefined ? { price: e.preco } : {})),
    ...criados('sauce', cfg).map((n) => ({ key: n.key, name: n.nome, price: n.preco })),
  ]
  const extras: ExtraOption[] = [
    ...editar(MENU.extras, 'extra', cfg, (e) => ({
      ...(e.preco15 !== undefined ? { price15cm: e.preco15 } : {}),
      ...(e.preco30 !== undefined ? { price30cm: e.preco30 } : {}),
    })),
    ...criados('extra', cfg).map((n) => ({
      key: n.key, name: n.nome, price15cm: n.preco15 ?? 0, price30cm: n.preco30 ?? n.preco15 ?? 0,
    })),
  ]
  return { ...MENU, breads, meats, cheeses, salads, sauces, extras }
}

/** Cardápio da salada com as edições da loja aplicadas. */
export function bowlComEdicoes(cfg: IngredientsConfig): BowlConfig {
  const grupos = BOWL_BUILDER.grupos.map((g) => {
    const grupo = grupoBowl(g.id)
    const opcoes = [
      ...g.opcoes.flatMap((o) => {
        const e = cfg.edicoes[chaveItem(grupo, o.id)]
        if (e?.removido) return []
        return [{ ...o, ...(e?.nome ? { nome: e.nome } : {}), ...(e?.preco !== undefined ? { preco: e.preco } : {}) }]
      }),
      ...criados(grupo, cfg).map((n) => ({ id: n.key, nome: n.nome, preco: n.preco ?? 0 })),
    ]
    return { ...g, opcoes }
  })
  return { ...BOWL_BUILDER, grupos }
}

/**
 * Nomes de tudo que existe hoje, para o carrinho, o WhatsApp e a comanda.
 *
 * Sem isso, um ingrediente criado no admin apareceria na comanda como a chave
 * crua ("picanha-grelhada"), porque esses textos procuram o nome no cardápio
 * do código, que não conhece o item novo.
 */
export function nomesDoCatalogo(cfg: IngredientsConfig): [string, string][] {
  const menu = menuComEdicoes(cfg)
  const pares: [string, string][] = []
  const push = (grupo: string, itens: { key: string; name: string }[]) => {
    for (const i of itens) pares.push([chaveItem(grupo, i.key), i.name])
  }
  push('bread', menu.breads)
  push('meat', menu.meats)
  push('cheese', menu.cheeses)
  push('salad', menu.salads)
  push('sauce', menu.sauces)
  push('extra', menu.extras)
  for (const g of bowlComEdicoes(cfg).grupos) {
    for (const o of g.opcoes) pares.push([chaveItem(grupoBowl(g.id), o.id), o.nome])
  }
  return pares
}

// ─── Conversa com o servidor ─────────────────────────────────────────────────

let cache: IngredientsConfig | null = null
let voando: Promise<IngredientsConfig> | null = null

/**
 * Busca a configuração uma vez só por carregamento de página.
 *
 * Carrinho, montadores e cardápio pedem a mesma coisa quase ao mesmo tempo;
 * sem o cache seriam três ou quatro idas ao servidor para a mesma resposta.
 */
export function carregarCatalogo(recarregar = false): Promise<IngredientsConfig> {
  if (!recarregar && cache) return Promise.resolve(cache)
  if (!recarregar && voando) return voando
  voando = fetch('/api/ingredients', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => normalizar(d))
    .catch(() => CONFIG_VAZIA)
    .then((c) => {
      cache = c
      voando = null
      registrarNomesIngredientes(nomesDoCatalogo(c))
      return c
    })
  return voando
}

export async function salvarCatalogo(cfg: IngredientsConfig): Promise<IngredientsConfig> {
  const corpo = { disabled: cfg.disabled, edicoes: cfg.edicoes, novos: cfg.novos }
  try {
    const res = await fetch('/api/ingredients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    })
    if (res.ok) {
      const salvo = normalizar(await res.json())
      cache = salvo
      registrarNomesIngredientes(nomesDoCatalogo(salvo))
      return salvo
    }
  } catch {}
  // Mesmo sem o servidor a tela continua mostrando o que a pessoa acabou de
  // fazer; quem avisa que não salvou é quem chamou.
  cache = normalizar(corpo)
  return cache
}

/** O que já está em memória, para quem não pode esperar o fetch. */
export function catalogoEmCache(): IngredientsConfig {
  return cache ?? CONFIG_VAZIA
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useIngredientsCatalog() {
  const [cfg, setCfg] = useState<IngredientsConfig>(() => catalogoEmCache())
  const [carregado, setCarregado] = useState(cache !== null)

  useEffect(() => {
    let vivo = true
    carregarCatalogo().then((c) => { if (vivo) { setCfg(c); setCarregado(true) } })
    return () => { vivo = false }
  }, [])

  const menu = useMemo(() => menuComEdicoes(cfg), [cfg])
  const bowl = useMemo(() => bowlComEdicoes(cfg), [cfg])
  const disabled = useMemo(() => new Set(cfg.disabled), [cfg])

  return {
    cfg, menu, bowl, disabled, carregado,
    aplicar: (proxima: IngredientsConfig) => setCfg(proxima),
    recarregar: () => carregarCatalogo(true).then((c) => { setCfg(c); return c }),
  }
}
