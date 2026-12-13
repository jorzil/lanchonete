// ============================================================================
// Bowls de salada — saladas prontas e "monte sua salada".
//
// Diferente dos subs, cuja customização tem forma fixa (pão, carne, queijos…),
// o bowl é montado por GRUPOS configuráveis: cada grupo tem um nome, um mínimo
// e um máximo de escolhas, e opções que podem custar ou não.
//
// O formato genérico existe porque a composição de salada muda de estação:
// manga entra no verão, abóbora no inverno. Com grupos, mudar o cardápio é
// mexer em dados; com campos fixos, seria mexer em código e em toda a tela.
// ============================================================================

export type BowlGroupKind = 'unico' | 'varios'

export interface BowlOption {
  id: string
  nome: string
  /** Quanto a opção soma ao bowl. Zero = incluída. */
  preco: number
  /** Opção desligada continua no cardápio, mas não pode ser escolhida. */
  ativo?: boolean
}

export interface BowlGroup {
  id: string
  nome: string
  /**
   * Rótulo curto para o resumo do pedido.
   *
   * O nome do grupo é escrito para quem está montando ("Vai uma proteína?"),
   * e fica estranho na comanda e no carrinho, onde cabe só "Proteína".
   */
  resumo?: string
  descricao?: string
  /** Quantas escolhas o grupo exige. Zero = opcional. */
  min: number
  max: number
  /** 'unico' troca a escolha ao clicar; 'varios' acumula até o máximo. */
  tipo: BowlGroupKind
  /** Permite repetir a mesma opção (ex: porção dupla de frango). */
  permiteRepetir?: boolean
  opcoes: BowlOption[]
}

export interface BowlConfig {
  /** Preço do bowl antes de qualquer opção paga. */
  precoBase: number
  grupos: BowlGroup[]
}

/**
 * Escolhas do cliente: para cada grupo, os ids escolhidos.
 *
 * É uma lista e não um conjunto porque um grupo pode permitir repetição — dois
 * frangos grelhados são duas entradas do mesmo id, e precisam ser cobrados duas
 * vezes.
 */
export type BowlEscolhas = Record<string, string[]>

/**
 * O que vai junto do item no carrinho, no pedido e na comanda.
 *
 * Guarda os NOMES além dos ids: o cardápio muda, e um pedido de três meses
 * atrás tem de continuar legível mesmo que a opção não exista mais.
 */
export interface BowlPedido {
  /** Id do bowl montado ou da salada pronta. */
  bowlId: string
  grupos: { grupo: string; itens: { nome: string; preco: number }[] }[]
  observacao?: string
}

// ─── Cardápio ────────────────────────────────────────────────────────────────

/**
 * "Monte sua salada": base inclusa, proteína e turbinada cobradas à parte.
 *
 * Os preços são o ponto de partida e vivem aqui para a loja poder ajustá-los
 * sem procurar pela tela inteira.
 */
export const BOWL_BUILDER: BowlConfig = {
  precoBase: 19.9,
  grupos: [
    {
      id: 'base',
      resumo: 'Base',
      nome: 'Escolha a base',
      descricao: 'As folhas da sua salada',
      min: 1,
      max: 2,
      tipo: 'varios',
      opcoes: [
        { id: 'alface-americana', nome: 'Alface americana', preco: 0 },
        { id: 'alface-roxa', nome: 'Alface roxa', preco: 0 },
        { id: 'rucula', nome: 'Rúcula', preco: 0 },
        { id: 'mix-folhas', nome: 'Mix de folhas', preco: 0 },
      ],
    },
    {
      id: 'ingredientes',
      resumo: 'Ingredientes',
      nome: 'Escolha os ingredientes',
      descricao: 'Até 4, sem custo',
      min: 0,
      max: 4,
      tipo: 'varios',
      opcoes: [
        { id: 'tomate-cereja', nome: 'Tomate-cereja', preco: 0 },
        { id: 'cenoura', nome: 'Cenoura', preco: 0 },
        { id: 'brocolis', nome: 'Brócolis', preco: 0 },
        { id: 'pepino', nome: 'Pepino', preco: 0 },
        { id: 'milho', nome: 'Milho', preco: 0 },
        { id: 'manga', nome: 'Manga', preco: 0 },
        { id: 'cebola-roxa', nome: 'Cebola roxa', preco: 0 },
        { id: 'batata-rustica', nome: 'Batata rústica', preco: 0 },
        { id: 'beterraba', nome: 'Beterraba', preco: 0 },
        { id: 'grao-de-bico', nome: 'Grão-de-bico', preco: 0 },
      ],
    },
    {
      id: 'proteina',
      resumo: 'Proteína',
      nome: 'Vai uma proteína?',
      descricao: 'Pode escolher mais de uma',
      min: 0,
      max: 4,
      tipo: 'varios',
      permiteRepetir: true,
      opcoes: [
        { id: 'frango-grelhado', nome: 'Frango grelhado', preco: 8 },
        { id: 'frango-empanado', nome: 'Frango empanado', preco: 10 },
        { id: 'tilapia-grelhada', nome: 'Tilápia grelhada', preco: 13 },
        { id: 'salmao-grelhado', nome: 'Salmão grelhado', preco: 17 },
      ],
    },
    {
      id: 'molho',
      resumo: 'Molho',
      nome: 'Escolha seu molho preferido',
      descricao: 'Um potinho por nossa conta',
      min: 0,
      max: 1,
      tipo: 'unico',
      opcoes: [
        { id: 'mostarda-mel', nome: 'Mostarda e mel', preco: 0 },
        { id: 'ervas', nome: 'Ervas', preco: 0 },
        { id: 'pesto', nome: 'Pesto', preco: 0 },
        { id: 'queijo', nome: 'Queijo', preco: 0 },
        { id: 'barbecue', nome: 'Barbecue', preco: 0 },
        { id: 'ranch', nome: 'Ranch', preco: 0 },
      ],
    },
    {
      id: 'turbine',
      resumo: 'Adicionais',
      nome: 'Turbine a sua salada',
      descricao: 'Opcional, cobrado à parte',
      min: 0,
      max: 20,
      tipo: 'varios',
      permiteRepetir: true,
      opcoes: [
        { id: 'add-molho-mostarda', nome: 'Molho mostarda e mel', preco: 3 },
        { id: 'add-molho-ervas', nome: 'Molho de ervas', preco: 3 },
        { id: 'add-molho-pesto', nome: 'Molho pesto', preco: 3 },
        { id: 'add-molho-queijo', nome: 'Molho de queijo', preco: 3 },
        { id: 'add-palmito', nome: 'Palmito', preco: 4 },
        { id: 'add-batata-rustica', nome: 'Batata rústica', preco: 5 },
        { id: 'add-mandioca', nome: 'Mandioca', preco: 5 },
        { id: 'add-provolone', nome: 'Queijo provolone', preco: 5 },
        { id: 'add-ovo-codorna', nome: 'Ovo de codorna', preco: 5 },
        { id: 'add-penne', nome: 'Macarrão penne', preco: 5 },
        { id: 'add-chips-batata-doce', nome: 'Chips de batata doce', preco: 5 },
        { id: 'add-parmesao', nome: 'Parmesão', preco: 6 },
        { id: 'add-castanhas', nome: 'Castanhas', preco: 6 },
      ],
    },
  ],
}

/** Molhos vendidos avulsos, em potinho. */
export const MOLHOS_AVULSOS = [
  { id: 'molho-mostarda-mel', nome: 'Molho mostarda e mel', preco: 3 },
  { id: 'molho-ervas', nome: 'Molho de ervas', preco: 3 },
  { id: 'molho-pesto', nome: 'Molho pesto', preco: 3 },
  { id: 'molho-queijo', nome: 'Molho de queijo', preco: 3 },
  { id: 'molho-barbecue', nome: 'Molho barbecue', preco: 3 },
  { id: 'molho-ranch', nome: 'Molho ranch', preco: 3 },
]

/**
 * Tira do cardápio as opções que a loja desligou (ou que acabaram no estoque).
 *
 * Grupo que ficou sem nenhuma opção some: deixar "Escolha a base" na tela sem
 * base nenhuma para escolher travaria o pedido num passo impossível. Pelo mesmo
 * motivo o mínimo encolhe até caber no que sobrou.
 */
export function filtrarBowlConfig(
  cfg: BowlConfig,
  indisponivel: (grupoId: string, opcaoId: string) => boolean,
): BowlConfig {
  const grupos = cfg.grupos
    .map((g) => ({ ...g, opcoes: g.opcoes.filter((o) => o.ativo !== false && !indisponivel(g.id, o.id)) }))
    .filter((g) => g.opcoes.length > 0)
    .map((g) => ({
      ...g,
      min: Math.min(g.min, g.opcoes.length),
      max: g.permiteRepetir ? g.max : Math.min(g.max, g.opcoes.length),
    }))
  return { ...cfg, grupos }
}

// ─── Contas ──────────────────────────────────────────────────────────────────

function mapaDeOpcoes(cfg: BowlConfig): Map<string, BowlOption> {
  const m = new Map<string, BowlOption>()
  for (const g of cfg.grupos) for (const o of g.opcoes) m.set(`${g.id}:${o.id}`, o)
  return m
}

/**
 * Preço do bowl montado: a base mais cada opção escolhida.
 *
 * Soma por OCORRÊNCIA, não por opção distinta: quem pede dois frangos paga
 * dois frangos.
 */
export function precoBowl(cfg: BowlConfig, escolhas: BowlEscolhas): number {
  const opcoes = mapaDeOpcoes(cfg)
  let total = cfg.precoBase
  for (const g of cfg.grupos) {
    for (const id of escolhas[g.id] ?? []) total += opcoes.get(`${g.id}:${id}`)?.preco ?? 0
  }
  // Centavos de ponto flutuante não chegam ao cliente: 19.9 + 8 + 0.1 teima em
  // virar 28.000000000000004 sem este arredondamento.
  return Math.round(total * 100) / 100
}

/**
 * Grupos que ainda impedem o bowl de ir ao carrinho.
 *
 * Devolve os nomes, não os ids, porque o retorno vai direto para a tela — e
 * "Escolha a base" diz ao cliente o que fazer, enquanto "base" não diz.
 */
export function gruposPendentes(cfg: BowlConfig, escolhas: BowlEscolhas): string[] {
  return cfg.grupos
    .filter((g) => g.min > 0 && (escolhas[g.id]?.length ?? 0) < g.min)
    .map((g) => g.nome)
}

export function bowlCompleto(cfg: BowlConfig, escolhas: BowlEscolhas): boolean {
  return gruposPendentes(cfg, escolhas).length === 0
}

/**
 * Pode escolher mais uma opção deste grupo?
 *
 * Grupo de escolha única nunca "enche": clicar troca a escolha em vez de somar.
 */
export function podeEscolherMais(g: BowlGroup, escolhas: BowlEscolhas): boolean {
  if (g.tipo === 'unico') return true
  return (escolhas[g.id]?.length ?? 0) < g.max
}

/** Aplica um clique numa opção e devolve as escolhas novas. */
export function alternarOpcao(
  g: BowlGroup,
  escolhas: BowlEscolhas,
  opcaoId: string,
): BowlEscolhas {
  const atuais = escolhas[g.id] ?? []

  if (g.tipo === 'unico') {
    // Clicar na que já está marcada desmarca — é como o cliente desfaz uma
    // escolha num grupo opcional.
    const nova = atuais[0] === opcaoId ? [] : [opcaoId]
    return { ...escolhas, [g.id]: nova }
  }

  if (!g.permiteRepetir && atuais.includes(opcaoId)) {
    return { ...escolhas, [g.id]: atuais.filter((x) => x !== opcaoId) }
  }
  if (atuais.length >= g.max) return escolhas
  return { ...escolhas, [g.id]: [...atuais, opcaoId] }
}

/** Remove uma ocorrência da opção (o botão de menos nos grupos que repetem). */
export function removerOpcao(g: BowlGroup, escolhas: BowlEscolhas, opcaoId: string): BowlEscolhas {
  const atuais = escolhas[g.id] ?? []
  const i = atuais.lastIndexOf(opcaoId)
  if (i < 0) return escolhas
  return { ...escolhas, [g.id]: [...atuais.slice(0, i), ...atuais.slice(i + 1)] }
}

export function quantidadeEscolhida(escolhas: BowlEscolhas, grupoId: string, opcaoId: string): number {
  return (escolhas[grupoId] ?? []).filter((x) => x === opcaoId).length
}

/**
 * Congela as escolhas no formato que viaja com o pedido.
 *
 * Grupo sem escolha nenhuma fica de fora: a comanda da cozinha tem de caber no
 * papel, e linha vazia só atrapalha quem está montando.
 */
export function montarBowlPedido(
  cfg: BowlConfig,
  bowlId: string,
  escolhas: BowlEscolhas,
  observacao?: string,
): BowlPedido {
  const opcoes = mapaDeOpcoes(cfg)
  const grupos = cfg.grupos
    .map((g) => ({
      grupo: g.resumo ?? g.nome,
      itens: (escolhas[g.id] ?? []).map((id) => {
        const o = opcoes.get(`${g.id}:${id}`)
        return { nome: o?.nome ?? id, preco: o?.preco ?? 0 }
      }),
    }))
    .filter((g) => g.itens.length > 0)
  return { bowlId, grupos, observacao: observacao?.trim() || undefined }
}

/**
 * Resumo em texto, para WhatsApp e comanda.
 *
 * Agrupa as repetições em "2x Frango grelhado" em vez de repetir a linha: é
 * mais curto no papel e mais rápido de ler na correria.
 */
export function resumoBowl(bowl: BowlPedido, separador = '\n'): string {
  const linhas = bowl.grupos.map((g) => {
    const contagem = new Map<string, number>()
    for (const i of g.itens) contagem.set(i.nome, (contagem.get(i.nome) ?? 0) + 1)
    const itens = [...contagem].map(([nome, n]) => (n > 1 ? `${n}x ${nome}` : nome))
    return `${g.grupo}: ${itens.join(', ')}`
  })
  if (bowl.observacao) linhas.push(`Obs: ${bowl.observacao}`)
  return linhas.join(separador)
}

/** Nome curto do bowl montado, para a linha do carrinho e do pedido. */
export function nomeDoBowl(bowl: BowlPedido): string {
  const proteinas = bowl.grupos.find((g) => /prote/i.test(g.grupo))?.itens ?? []
  if (proteinas.length === 0) return 'Salada montada'
  const nomes = [...new Set(proteinas.map((p) => p.nome))]
  return `Salada montada · ${nomes.join(' + ')}`
}
