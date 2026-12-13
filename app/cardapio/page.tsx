'use client'

import Image from 'next/image'
import { useState, useMemo, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import { Search, X, SlidersHorizontal } from 'lucide-react'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { useCart } from '@/contexts/cart-context'
import { PRODUCTS, formatCurrency, effectivePrice, type Product } from '@/lib/data'
import { BOWL_BUILDER } from '@/lib/bowls'
import { fetchDisabledProducts } from '@/lib/products-availability'
import { fetchProductOverrides, materializeCustomProducts, type OverridesMap } from '@/lib/product-overrides'
import { fetchPromotions, applyPromotions, activePromotions, formatHour, type Promotion } from '@/lib/promotions'
import { toast } from 'sonner'
import { IdentificationModal } from '@/components/cart/IdentificationModal'

const SandwichBuilder = dynamic(() => import('@/components/builder/sandwich-builder').then(m => ({ default: m.SandwichBuilder })), { ssr: false })
const BreadPickerModal = dynamic(() => import('@/components/builder/bread-picker-modal').then(m => ({ default: m.BreadPickerModal })), { ssr: false })
const ComboPickerModal = dynamic(() => import('@/components/builder/combo-picker-modal').then(m => ({ default: m.ComboPickerModal })), { ssr: false })
const BowlBuilder = dynamic(() => import('@/components/builder/bowl-builder').then(m => ({ default: m.BowlBuilder })), { ssr: false })

const CATS = [
  { key: 'all',       label: 'Tudo',          count: PRODUCTS.filter(p => p.active).length },
  { key: 'monte',     label: 'Monte Seu Sub', count: 2 },
  { key: 'subs-15cm', label: 'Subs 15cm',     count: PRODUCTS.filter(p => p.active && p.category === 'subs-15cm').length },
  { key: 'subs-30cm', label: 'Subs 30cm',     count: PRODUCTS.filter(p => p.active && p.category === 'subs-30cm').length },
  { key: 'saladas',   label: 'Saladas',       count: PRODUCTS.filter(p => p.active && p.category === 'saladas').length + 1 },
  { key: 'cookies',   label: 'Cookies',       count: PRODUCTS.filter(p => p.active && p.category === 'cookies').length },
  { key: 'combos',    label: 'Combos',        count: PRODUCTS.filter(p => p.active && p.category === 'combos').length },
  { key: 'bebidas',   label: 'Bebidas',       count: PRODUCTS.filter(p => p.active && p.category === 'bebidas').length },
]

function ImageLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        className="absolute top-4 right-4 text-white/60 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-2 transition-colors"
        onClick={onClose}
        aria-label="Fechar"
      >
        <X size={22} />
      </button>
      <div className="relative max-w-2xl w-full max-h-[85vh] aspect-[4/3] rounded-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <Image src={src} alt={alt} fill className="object-cover" sizes="(max-width:768px) 100vw, 672px" />
      </div>
      <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/50 text-[13px] font-medium">{alt}</p>
    </div>
  )
}

function ProductCard({ product, onBread, onAdd, onCombo, onSalada }: {
  product: Product
  onBread: (p: Product) => void
  onAdd: (p: Product) => void
  onCombo: (p: Product) => void
  onSalada?: (p: Product) => void
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const isSub = product.category === 'subs-15cm' || product.category === 'subs-30cm'
  const isCombo = product.category === 'combos'
  // A salada pronta ainda tem escolha: o molho que acompanha e os adicionais.
  const isSalada = product.category === 'saladas' && !!onSalada
  const abrir = () => (isSub ? onBread(product) : isCombo ? onCombo(product) : isSalada ? onSalada!(product) : onAdd(product))

  return (
    <>
      {lightboxOpen && product.imageUrl && (
        <ImageLightbox src={product.imageUrl} alt={product.name} onClose={() => setLightboxOpen(false)} />
      )}
    {/* h-full: sem isso o card encolhe para o seu conteúdo e os preços/botões
        da mesma linha param em alturas diferentes. */}
    <div className="group h-full flex flex-col bg-navy-surface rounded-2xl overflow-hidden border border-white/6 hover:border-brand/40 hover:shadow-[0_0_40px_rgba(238,92,19,0.08)] transition-all duration-400 cursor-pointer">
      <div
        className="relative aspect-[4/3] overflow-hidden bg-navy-deep"
        onClick={() => product.imageUrl && setLightboxOpen(true)}
      >
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            className="object-cover card-img transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width:640px) 50vw,(max-width:1024px) 33vw,20vw"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement
              target.style.display = 'none'
              const fallback = target.nextElementSibling as HTMLElement | null
              if (fallback) fallback.style.display = 'flex'
            }}
          />
        ) : null}
        <div
          className="h-full items-center justify-center text-5xl"
          style={{ display: product.imageUrl ? 'none' : 'flex' }}
        >
          {product.image}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-navy-surface/50 via-transparent to-transparent" />
        {product.imageUrl && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <span className="bg-black/50 text-white text-[11px] font-bold px-3 py-1.5 rounded-full backdrop-blur-sm">Ver foto</span>
          </div>
        )}
        {product.badge && (
          <span className="absolute top-3 left-3 bg-brand text-white text-[10px] font-bold tracking-wide uppercase px-2.5 py-1 rounded-full">
            {product.badge.label.replace(/[^\w\s]/g, '').trim()}
          </span>
        )}
      </div>

      <div
        className="p-4 flex flex-col flex-1"
        onClick={abrir}
      >
        <div className="flex-1">
          <h3 className="font-bold text-white text-[14px] leading-snug mb-1">{product.name}</h3>
          <p className="text-white/35 text-[12px] leading-relaxed">{product.description}</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:justify-between mt-4 pt-3.5 border-t border-white/6">
          <div>
            <p className="text-[9px] text-white/25 font-medium uppercase tracking-wider mb-0.5">a partir de</p>
            {product.promoPrice != null && product.promoPrice > 0 && product.promoPrice < product.price ? (
              <div className="flex items-baseline gap-1.5">
                <p className="text-[11px] text-white/30 line-through leading-none tabular-nums">{formatCurrency(product.price)}</p>
                <p className="text-[16px] font-black text-emerald-400 leading-none tabular-nums">{formatCurrency(product.promoPrice)}</p>
              </div>
            ) : (
              <p className="text-[16px] font-black text-white leading-none tabular-nums">{formatCurrency(product.price)}</p>
            )}
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); abrir() }}
            className="flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 w-full sm:w-auto bg-white/6 hover:bg-brand border border-white/10 hover:border-brand text-white text-[12px] font-bold px-3.5 py-2 rounded-full transition-all duration-200"
          >
            {isSub ? 'Personalizar' : isCombo ? 'Montar combo' : isSalada ? 'Escolher molho' : 'Adicionar'}
          </button>
        </div>
      </div>
    </div>
    </>
  )
}

export default function CardapioPage() {
  const [active, setActive] = useState('all')
  const [search, setSearch] = useState('')
  const [builderProduct, setBuilderProduct] = useState<Product | undefined>()
  const [builderOpen, setBuilderOpen] = useState(false)
  const [breadProduct, setBreadProduct] = useState<Product | null>(null)
  const [bowlOpen, setBowlOpen] = useState(false)
  const [saladaProduct, setSaladaProduct] = useState<Product | null>(null)
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [agora, setAgora] = useState(() => new Date())
  const [comboProduct, setComboProduct] = useState<Product | null>(null)
  const [sticky, setSticky] = useState(false)
  const [idModalOpen, setIdModalOpen] = useState(false)
  const [disabledProducts, setDisabledProducts] = useState<Set<string>>(new Set())
  const [overrides, setOverrides] = useState<OverridesMap>({})
  const sentinelRef = useRef<HTMLDivElement>(null)
  const { addItem, items, subtotal, total, deliveryFee, clearCart } = useCart()

  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => setSticky(!e.isIntersecting), { threshold: 0 })
    if (sentinelRef.current) obs.observe(sentinelRef.current)
    return () => obs.disconnect()
  }, [])

  // Produtos desativados + edições (descrição/preço) do admin (Supabase)
  useEffect(() => {
    fetchDisabledProducts().then(setDisabledProducts)
    fetchProductOverrides().then(setOverrides)
    fetchPromotions().then(setPromotions)
  }, [])

  // Relógio próprio: a promoção começa e termina sozinha, sem recarregar a
  // página — sem isso o cliente ficaria vendo o preço velho até dar F5.
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  // Aplica as edições do admin sobre os produtos base e, por cima, as
  // promoções que estiverem valendo neste horário.
  const effectiveProducts = useMemo(
    () => applyPromotions([
      ...PRODUCTS.map(p => ({ ...p, ...(overrides[p.id] ?? {}) })),
      // produtos criados/duplicados no admin
      ...materializeCustomProducts(overrides, new Set(PRODUCTS.map(p => p.id))),
    ], promotions, agora),
    [overrides, promotions, agora]
  )

  const promosAtivas = useMemo(() => activePromotions(promotions, agora), [promotions, agora])

  // Pré-seleciona a categoria a partir do ?cat= da URL (ex: vindo da Home)
  useEffect(() => {
    const cat = new URLSearchParams(window.location.search).get('cat')
    if (cat && CATS.some(c => c.key === cat)) setActive(cat)
  }, [])

  const showMonte = active === 'all' || active === 'monte'
  const showSaladas = active === 'all' || active === 'saladas'
  const filtered = useMemo(() => {
    if (active === 'monte') return []
    let list = effectiveProducts.filter(p => p.active && !disabledProducts.has(p.id))
    if (active !== 'all') list = list.filter(p => p.category === active)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
    }
    return list
  }, [active, search, disabledProducts, effectiveProducts])

  // Produtos com preço promocional viram destaque "Lanche do Dia"
  const promoProducts = useMemo(
    () => effectiveProducts.filter(p =>
      p.active && !disabledProducts.has(p.id) &&
      p.promoPrice != null && p.promoPrice > 0 && p.promoPrice < p.price
    ),
    [effectiveProducts, disabledProducts]
  )

  const handleAdd = (p: Product) => {
    addItem({ productId: p.id, name: p.name, price: effectivePrice(p), quantity: 1, image: p.image })
    toast.success(`${p.name} adicionado!`)
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-navy">

        {/* Page header */}
        <section className="relative bg-navy pt-28 pb-14 overflow-hidden">
          {/* Glow */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-brand/5 blur-[100px] rounded-full" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:80px_80px]" />
          </div>

          <div className="relative max-w-7xl mx-auto px-5 sm:px-8">
            <div className="h-full animate-slide-up">
              <p className="text-[11px] font-semibold text-brand uppercase tracking-[0.22em] mb-3">Mais Sub</p>
              <h1 className="text-[2.8rem] sm:text-[3.8rem] font-black text-white leading-[1.04] tracking-[-0.045em] mb-5">
                Cardápio
              </h1>
              <p className="text-white/35 text-[15px] max-w-md leading-relaxed mb-8">
                Subs prontos ou monte do seu jeito — 15cm e 30cm, com os ingredientes que você quiser.
              </p>
              {/* Search */}
              <div className="relative max-w-sm">
                <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/25" />
                <input
                  type="text"
                  placeholder="Buscar no cardápio…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full h-11 pl-10 pr-9 rounded-full bg-white/6 border border-white/10 text-white placeholder-white/25 text-[14px] outline-none focus:border-brand/40 focus:bg-white/8 transition-all"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <div ref={sentinelRef} className="h-px" />

        {/* Filter bar */}
        <div className={`bg-navy/95 backdrop-blur-xl border-b border-white/6 z-40 transition-shadow ${sticky ? 'sticky top-16 shadow-[0_4px_30px_rgba(0,0,0,0.4)]' : ''}`}>
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-3">
              <SlidersHorizontal size={13} className="text-white/20 shrink-0" />
              {CATS.map(cat => (
                <button
                  key={cat.key}
                  onClick={() => setActive(cat.key)}
                  className={`cat-pill shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold transition-all ${
                    active === cat.key
                      ? 'bg-brand text-white shadow-[0_0_20px_rgba(238,92,19,0.3)]'
                      : 'text-white/35 hover:bg-white/6 hover:text-white border border-white/8'
                  }`}
                >
                  {cat.label}
                  <span className={`text-[11px] font-bold ${active === cat.key ? 'text-white/70' : 'text-white/20'}`}>
                    {cat.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Promoção por horário valendo agora */}
        {promosAtivas.length > 0 && (
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6">
            {promosAtivas.map((promo) => {
              const nomes = effectiveProducts
                .filter((p) => promo.productIds.includes(p.id) && p.active !== false)
                .map((p) => p.name.replace(/ 30cm$/, ''))
              const unicos = [...new Set(nomes)]
              return (
                <div key={promo.id} className="rounded-2xl border-2 border-emerald-500/50 bg-emerald-500/10 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-xl">🕛</span>
                    <p className="text-lg font-black text-emerald-400">{promo.name}</p>
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      até {formatHour(promo.end)}
                    </span>
                  </div>
                  {unicos.length > 0 && (
                    <p className="mt-1.5 text-[13px] text-white/60">{unicos.join(' · ')}</p>
                  )}
                  <p className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-[13px] font-bold text-white">
                    {promo.price15 > 0 && <span>15cm <span className="text-emerald-400">{formatCurrency(promo.price15)}</span></span>}
                    {promo.price30 > 0 && <span>30cm <span className="text-emerald-400">{formatCurrency(promo.price30)}</span></span>}
                  </p>
                </div>
              )
            })}
          </div>
        )}

        {/* Grid */}
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
          <p className="text-[13px] text-white/25 mb-7">
            <span className="font-bold text-white/60">{filtered.length}</span> {filtered.length === 1 ? 'item' : 'itens'}
            {search && <> para <span className="font-bold text-white/60">&ldquo;{search}&rdquo;</span></>}
          </p>

          {(showMonte || showSaladas || filtered.length > 0) ? (
            <div className="space-y-8">
              {/* Lanche do Dia — produtos com preço promocional */}
              {active === 'all' && !search && promoProducts.length > 0 && (
                <div>
                  <h2 className="text-[11px] font-bold text-amber-400 uppercase tracking-[0.2em] mb-4">🔥 Lanche do Dia</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                    {promoProducts.map((product, i) => (
                      <div key={product.id} className="h-full animate-slide-up" style={{ animationDelay: `${Math.min(i * 0.04, 0.25)}s` }}>
                        <ProductCard
                          product={{ ...product, badge: { label: '🔥 Lanche do Dia', color: 'bg-amber-500' } }}
                          onBread={p => setBreadProduct(p)}
                          onAdd={handleAdd}
                          onCombo={p => setComboProduct(p)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Monte Seu Sub cards */}
              {showMonte && (
                <div>
                  <h2 className="text-[11px] font-bold text-brand uppercase tracking-[0.2em] mb-4">Monte Seu Sub</h2>
                  <div className="grid grid-cols-2 gap-3.5">
                    {([
                      { size: '15cm' as const, price: 25.9, desc: 'Escolha pão, carne, queijo, saladas, molhos e extras — tudo do seu jeito' },
                      { size: '30cm' as const, price: 37.9, desc: 'Versão família — personalize cada detalhe do seu sub tamanho família' },
                    ] as { size: '15cm' | '30cm'; price: number; desc: string }[]).map(({ size, price, desc }) => {
                      const dummyProduct: Product = {
                        id: `monte-${size}`, name: `Monte Seu Sub ${size}`,
                        description: desc, price, image: '🥖',
                        category: size === '15cm' ? 'subs-15cm' : 'subs-30cm', active: true,
                      }
                      return (
                        <div key={size} className="h-full animate-slide-up">
                          <div
                            onClick={() => { setBuilderProduct(dummyProduct); setBuilderOpen(true) }}
                            className="group h-full flex flex-col bg-navy-surface rounded-2xl overflow-hidden border-2 border-brand/30 hover:border-brand/70 hover:shadow-[0_0_40px_rgba(238,92,19,0.15)] transition-all duration-300 cursor-pointer"
                          >
                            <div className="relative aspect-[4/3] overflow-hidden bg-navy-deep">
                              <Image
                                src={size === '15cm' ? '/15 cm.jpg' : '/30 cm.jpg'}
                                alt={`Monte Seu Sub ${size}`}
                                fill
                                className="object-cover"
                                sizes="(max-width:640px) 50vw,33vw"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-navy-surface/40 via-transparent to-transparent" />
                              <span className="absolute top-3 left-3 bg-brand text-white text-[10px] font-bold tracking-wide uppercase px-2.5 py-1 rounded-full">
                                Personalize
                              </span>
                            </div>
                            <div className="p-4 flex flex-col flex-1">
                              <h3 className="font-bold text-white text-[14px] leading-snug mb-1">Monte Seu Sub {size}</h3>
                              <p className="text-white/35 text-[12px] leading-relaxed line-clamp-2 flex-1">{desc}</p>
                              <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-white/6">
                                <div>
                                  <p className="text-[9px] text-white/25 font-medium uppercase tracking-wider mb-0.5">a partir de</p>
                                  <p className="text-[17px] font-black text-white">{formatCurrency(price)}</p>
                                </div>
                                <span className="text-[12px] font-bold bg-brand text-white px-3 py-1.5 rounded-lg group-hover:bg-brand-hover transition-colors">
                                  Montar
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Subs Prontos */}
              {filtered.filter(p => p.category === 'subs-15cm' || p.category === 'subs-30cm').length > 0 && (
                <div>
                  {showMonte && <h2 className="text-[11px] font-bold text-brand uppercase tracking-[0.2em] mb-4">Subs Prontos</h2>}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                    {filtered.filter(p => p.category === 'subs-15cm' || p.category === 'subs-30cm').map((product, i) => (
                      <div key={product.id} className="h-full animate-slide-up" style={{ animationDelay: `${Math.min(i * 0.04, 0.25)}s` }}>
                        <ProductCard
                          product={product}
                          onBread={p => setBreadProduct(p)}
                          onAdd={handleAdd}
                          onCombo={p => setComboProduct(p)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Saladas */}
              {showSaladas && (
                <div>
                  <h2 className="text-[11px] font-bold text-brand uppercase tracking-[0.2em] mb-4">Saladas</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                    {/* O montador vem primeiro: é a porta de entrada da linha,
                        e quem quer salada pronta reconhece a dela logo ao lado. */}
                    <div className="h-full animate-slide-up">
                      <button
                        type="button"
                        onClick={() => setBowlOpen(true)}
                        className="group h-full w-full flex flex-col bg-navy-surface rounded-2xl overflow-hidden border-2 border-brand/30 hover:border-brand/70 hover:shadow-[0_0_40px_rgba(238,92,19,0.15)] transition-all duration-300 text-left"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-navy-deep flex items-center justify-center">
                          <span className="text-6xl" aria-hidden>🥗</span>
                          <span className="absolute top-3 left-3 bg-brand text-white text-[10px] font-bold tracking-wide uppercase px-2.5 py-1 rounded-full">
                            Personalize
                          </span>
                        </div>
                        <div className="p-4 flex flex-col flex-1">
                          <h3 className="font-bold text-white text-[14px] leading-snug mb-1">Monte sua salada</h3>
                          <p className="text-white/35 text-[12px] leading-relaxed line-clamp-2 flex-1">
                            Escolha a base, os ingredientes, a proteína e o molho — do seu jeito
                          </p>
                          <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-white/6">
                            <div>
                              <p className="text-[9px] text-white/25 font-medium uppercase tracking-wider mb-0.5">a partir de</p>
                              <p className="text-[17px] font-black text-white">{formatCurrency(BOWL_BUILDER.precoBase)}</p>
                            </div>
                            <span className="text-[12px] font-bold bg-brand text-white px-3 py-1.5 rounded-lg group-hover:bg-brand-hover transition-colors">
                              Montar
                            </span>
                          </div>
                        </div>
                      </button>
                    </div>
                    {filtered.filter(p => p.category === 'saladas').map((product, i) => (
                      <div key={product.id} className="h-full animate-slide-up" style={{ animationDelay: `${Math.min((i + 1) * 0.04, 0.25)}s` }}>
                        <ProductCard product={product} onBread={p => setBreadProduct(p)} onAdd={handleAdd} onCombo={p => setComboProduct(p)} onSalada={p => setSaladaProduct(p)} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cookies */}
              {filtered.filter(p => p.category === 'cookies').length > 0 && (
                <div>
                  <h2 className="text-[11px] font-bold text-brand uppercase tracking-[0.2em] mb-4">Cookies</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                    {filtered.filter(p => p.category === 'cookies').map((product, i) => (
                      <div key={product.id} className="h-full animate-slide-up" style={{ animationDelay: `${Math.min(i * 0.04, 0.25)}s` }}>
                        <ProductCard product={product} onBread={p => setBreadProduct(p)} onAdd={handleAdd} onCombo={p => setComboProduct(p)} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Combos */}
              {filtered.filter(p => p.category === 'combos').length > 0 && (
                <div>
                  <h2 className="text-[11px] font-bold text-brand uppercase tracking-[0.2em] mb-4">Combos <span className="text-green-400">— 5% OFF</span></h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                    {filtered.filter(p => p.category === 'combos').map((product, i) => (
                      <div key={product.id} className="h-full animate-slide-up" style={{ animationDelay: `${Math.min(i * 0.04, 0.25)}s` }}>
                        <ProductCard product={product} onBread={p => setBreadProduct(p)} onAdd={handleAdd} onCombo={p => setComboProduct(p)} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bebidas */}
              {filtered.filter(p => p.category === 'bebidas').length > 0 && (
                <div>
                  <h2 className="text-[11px] font-bold text-brand uppercase tracking-[0.2em] mb-4">Bebidas</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                    {filtered.filter(p => p.category === 'bebidas').map((product, i) => (
                      <div key={product.id} className="h-full animate-slide-up" style={{ animationDelay: `${Math.min(i * 0.04, 0.25)}s` }}>
                        <ProductCard
                          product={product}
                          onBread={p => setBreadProduct(p)}
                          onAdd={handleAdd}
                          onCombo={p => setComboProduct(p)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="animate-slide-up-sm py-24 text-center">
              <p className="text-4xl mb-4">🔍</p>
              <h3 className="font-bold text-white text-lg mb-2">Nenhum resultado</h3>
              <p className="text-white/35 text-[14px] mb-6">Tente outro termo ou limpe os filtros.</p>
              <button
                onClick={() => { setSearch(''); setActive('all') }}
                className="inline-flex items-center gap-2 border border-white/12 hover:border-white/25 text-white/50 hover:text-white text-[13.5px] font-semibold px-6 py-2.5 rounded-full transition-all"
              >
                Limpar filtros
              </button>
            </div>
          )}
        </div>

        {/* WhatsApp CTA */}
        <div className="border-t border-white/6 bg-navy-deep py-12">
          <div className="max-w-xl mx-auto px-5 text-center">
            <p className="text-white/30 text-[13.5px] mb-5">Prefere pedir pelo WhatsApp?</p>
            <button
              onClick={() => {
                if (items.length === 0) {
                  toast.error('Adicione itens ao carrinho antes de pedir pelo WhatsApp.')
                  return
                }
                setIdModalOpen(true)
              }}
              className="inline-flex items-center gap-2.5 bg-[#25D366] hover:bg-[#1fbd5b] text-white font-bold px-7 py-3.5 rounded-full text-[14px] transition-all hover:shadow-[0_0_30px_rgba(37,211,102,0.35)]"
            >
              💬 Pedir pelo WhatsApp
            </button>
          </div>
        </div>
      </main>
      <Footer />
      <SandwichBuilder product={builderProduct} open={builderOpen} onClose={() => setBuilderOpen(false)} />
      <BreadPickerModal product={breadProduct} onClose={() => setBreadProduct(null)} />
      <ComboPickerModal product={comboProduct} onClose={() => setComboProduct(null)} />
      <BowlBuilder open={bowlOpen} onClose={() => setBowlOpen(false)} />
      <BowlBuilder open={!!saladaProduct} product={saladaProduct} onClose={() => setSaladaProduct(null)} />
      <IdentificationModal
        open={idModalOpen}
        onClose={() => setIdModalOpen(false)}
        items={items}
        subtotal={subtotal}
        total={total}
        deliveryFee={deliveryFee}
        onSuccess={clearCart}
      />
    </>
  )
}
