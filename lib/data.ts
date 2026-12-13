// Pure data module — NO React imports.
// Safe to import from Server Components and Client Components alike.

export type SizeOption = '15cm' | '30cm'
export interface BreadOption  { key: string; name: string; description: string; emoji: string }
export interface MeatOption   { key: string; name: string; description: string; emoji: string }
export interface CheeseOption { key: string; name: string }
export interface SaladOption  { key: string; name: string }
export interface SauceOption  { key: string; name: string; price?: number }
export interface ExtraOption  { key: string; name: string; price15cm: number; price30cm: number }

export interface SubCustomization {
  size: SizeOption
  bread: string
  meat: string
  cheeses: string[]
  salads: string[]
  sauces: string[]
  extras: Record<string, number>
  notes?: string
}

import type { BowlPedido } from '@/lib/bowls'

export interface Product {
  id: string
  name: string
  description: string
  price: number
  promoPrice?: number   // preço promocional (quando definido e menor que price)
  image: string
  imageUrl?: string
  category: 'subs-15cm' | 'subs-30cm' | 'saladas' | 'combos' | 'bebidas' | 'cookies'
  active: boolean
  badge?: { label: string; color: string }
  /** Itens que compõem o combo (padrão: cookie + refri quando category === 'combos') */
  comboItems?: ('cookie' | 'refri')[]
}

/** Preço efetivo: usa o promocional quando válido (menor que o normal). */
export function effectivePrice(p: { price: number; promoPrice?: number }): number {
  return p.promoPrice != null && p.promoPrice > 0 && p.promoPrice < p.price ? p.promoPrice : p.price
}

export interface CartItem {
  id: string
  productId: string
  name: string
  price: number
  quantity: number
  customization?: SubCustomization
  /** Escolhas do bowl montado ou da salada pronta, quando for uma salada. */
  bowl?: BowlPedido
  notes?: string
  image: string
}

export type OrderStatus = 'novo' | 'aceito' | 'em_preparo' | 'pronto' | 'saiu_entrega' | 'entregue' | 'cancelado'

export interface Address {
  cep: string; street: string; number: string; complement?: string
  neighborhood: string; city: string; state: string
}

export interface Customer    { name: string; phone: string }
export type PaymentMethod    = 'pix' | 'cartao-credito' | 'cartao-debito' | 'dinheiro'
export interface Coupon      {
  code: string; discount: number; type: 'percentage' | 'fixed' | 'free_shipping'
  /** Escopo do cupom — sem isto o carrinho descontaria o pedido inteiro. */
  scope?: 'todos' | 'apenas' | 'exceto'
  scopeProducts?: string[]
}
export interface LoyaltyPoints { customerId: string; points: number; history: { date: string; points: number; description: string }[] }

export type OrderSource = 'site' | 'whatsapp' | 'pdv' | 'ifood'

export const ORDER_SOURCE_LABELS: Record<OrderSource, { label: string; emoji: string }> = {
  site:     { label: 'Site',     emoji: '🌐' },
  whatsapp: { label: 'WhatsApp', emoji: '📱' },
  pdv:      { label: 'PDV',      emoji: '🏪' },
  ifood:    { label: 'iFood',    emoji: '🍔' },
}

export interface Order {
  id: string; orderNumber: string; items: CartItem[]
  customer: Customer; address?: Address
  orderType: 'entrega' | 'retirada'; paymentMethod: PaymentMethod
  subtotal: number; deliveryFee: number; discount: number; total: number
  status: OrderStatus; notes?: string; createdAt: string; updatedAt: string; coupon?: Coupon
  deliveryCode?: string // código de 4 dígitos p/ o motoboy confirmar a entrega
  source?: OrderSource  // origem do pedido (site/whatsapp/pdv/ifood)
  externalId?: string   // id do pedido na plataforma externa (ex: iFood)
  couponCode?: string   // código do cupom usado no pedido
}

// ─── MENU DATA ────────────────────────────────────────────────────────────────
export const MENU = {
  sizes: [
    { key: '15cm' as SizeOption, label: '15cm', price: 25.9, description: 'Perfeito para um lanche individual' },
    { key: '30cm' as SizeOption, label: '30cm', price: 37.9, description: 'Ideal para quem tem mais fome' },
  ],
  breads: [
    { key: 'tradicional',  name: 'Tradicional',   description: 'Pão clássico, macio e levemente tostado',         emoji: '🍞' },
    { key: '4-queijos',    name: '4 Queijos',     description: 'Pão recheado com blend especial de 4 queijos',     emoji: '🧀' },
  ] as BreadOption[],
  meats: [
    { key: 'frango-cream-cheese', name: 'Frango com Cream Cheese',    description: 'Frango grelhado com cream cheese cremoso',    emoji: '🍗' },
    { key: 'carne-suprema',       name: 'Carne Suprema com Requeijão',description: 'Carne bovina premium com requeijão especial', emoji: '🥩' },
    { key: 'lombo-defumado',      name: 'Lombo Defumado',             description: 'Lombo suíno defumado artesanalmente',         emoji: '🥓' },
  ] as MeatOption[],
  cheeses: [
    { key: 'mussarela',      name: 'Mussarela' },
    { key: 'cheddar-cremoso', name: 'Cheddar Cremoso' },
    { key: 'creme-ricota',   name: 'Creme de Ricota' },
    { key: 'queijo-parmesao', name: 'Queijo Parmesão' },
  ] as CheeseOption[],
  salads: [
    { key: 'alface',          name: 'Alface' },
    { key: 'tomate',          name: 'Tomate' },
    { key: 'cebola-roxa',     name: 'Cebola Roxa' },
    { key: 'picles',          name: 'Picles' },
    { key: 'azeitona',        name: 'Azeitona' },
    { key: 'rucula',          name: 'Rúcula' },
    { key: 'cenoura-ralada',  name: 'Cenoura Ralada' },
    { key: 'pimentao',        name: 'Pimentão' },
  ] as SaladOption[],
  sauces: [
    { key: 'chipotle',           name: 'Chipotle' },
    { key: 'mostarda-mel',       name: 'Mostarda e Mel' },
    { key: 'maionese-temperada', name: 'Maionese Temperada' },
    { key: 'ranch',              name: 'Ranch' },
    { key: 'barbecue',           name: 'Barbecue' },
    { key: 'baconese',           name: 'Baconese' },
  ] as SauceOption[],
  /** Teto de molhos por sub (o cliente não repete o mesmo molho). */
  maxSauces: 6,
  /** Os primeiros molhos saem sem custo. */
  freeSauces: 3,
  /** Preço de cada molho além da cota grátis (igual nos dois tamanhos). */
  saucePrice: 2,
  extras: [
    { key: 'bacon',               name: 'Bacon',                price15cm: 5, price30cm: 8 },
    { key: 'peito-peru',          name: 'Peito de Peru',        price15cm: 5, price30cm: 8 },
    { key: 'salaminho-italiano',  name: 'Salaminho Italiano',   price15cm: 5, price30cm: 8 },
    { key: 'presunto',            name: 'Presunto',             price15cm: 3, price30cm: 6 },
    { key: 'cebola-caramelizada', name: 'Cebola Caramelizada',  price15cm: 3, price30cm: 6 },
  ] as ExtraOption[],
}

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────
export const PRODUCTS: Product[] = [
  // ── Subs ────────────────────────────────────────────────────────────────────
  {
    id: 'sub-bacon-bbq', name: 'Bacon com Barbecue',
    description: 'Carne suprema com requeijão, cheddar cremoso, cebola roxa, picles e molho barbecue com bacon crocante',
    price: 27.9, image: '🥖', imageUrl: '/bacon-barbecue.jpg', category: 'subs-15cm', active: true,
    badge: { label: '🔥 Mais Pedido', color: 'bg-red-500' },
  },
  {
    id: 'sub-lombo-especial', name: 'Lombo Especial',
    description: 'Lombo suíno, mussarela, alface, tomate, cebola roxa, cebola caramelizada e mostarda com mel',
    price: 27.9, image: '🥖', imageUrl: '/lombo-especial.jpg', category: 'subs-15cm', active: true,
  },
  {
    id: 'sub-frango-ranch', name: 'Frango Ranch',
    description: 'Frango com cream cheese, cheddar, alface, tomate, cebola roxa e molho ranch',
    price: 27.9, image: '🥖', imageUrl: '/frango-ranch.jpg', category: 'subs-15cm', active: true,
  },
  {
    id: 'sub-italiano', name: 'Italiano Premium',
    description: 'Carne suprema com requeijão, salaminho italiano, mussarela, rúcula, tomate e baconese',
    price: 27.9, image: '🥖', imageUrl: '/italiano-premium.jpg', category: 'subs-15cm', active: true,
    badge: { label: '⭐ Destaque', color: 'bg-amber-500' },
  },
  {
    id: 'sub-lombo-defumado', name: 'Lombo Defumado',
    description: 'Lombo, cheddar cremoso, bacon crocante, picles e molho barbecue',
    price: 27.9, image: '🥖', imageUrl: '/lombo-defumado.jpg', category: 'subs-15cm', active: true,
  },
  {
    id: 'sub-frango-mais', name: 'Frango Coma+',
    description: 'Frango com cream cheese, mussarela, cebola caramelizada, mostarda com mel e barbecue',
    price: 27.9, image: '🥖', imageUrl: '/frango-coma.jpg', category: 'subs-15cm', active: true,
    badge: { label: '🆕 Novo', color: 'bg-green-500' },
  },
  {
    id: 'sub-ipanema', name: 'Ipanema',
    description: 'Carne suprema com cream cheese, mussarela, bacon, picles, baconese e barbecue',
    price: 27.9, image: '🥖', imageUrl: '/ipanema.jpg', category: 'subs-15cm', active: true,
  },
  // ── Subs 30cm ────────────────────────────────────────────────────────────────
  {
    id: 'sub-bacon-bbq-30', name: 'Bacon com Barbecue 30cm',
    description: 'Carne suprema com requeijão, cheddar cremoso, cebola roxa, picles e molho barbecue com bacon crocante',
    price: 52.9, image: '🥖', imageUrl: '/bacon-barbecue.jpg', category: 'subs-30cm', active: true,
    badge: { label: '🔥 Mais Pedido', color: 'bg-red-500' },
  },
  {
    id: 'sub-lombo-especial-30', name: 'Lombo Especial 30cm',
    description: 'Lombo suíno, mussarela, alface, tomate, cebola roxa, cebola caramelizada e mostarda com mel',
    price: 52.9, image: '🥖', imageUrl: '/lombo-especial.jpg', category: 'subs-30cm', active: true,
  },
  {
    id: 'sub-frango-ranch-30', name: 'Frango Ranch 30cm',
    description: 'Frango com cream cheese, cheddar, alface, tomate, cebola roxa e molho ranch',
    price: 52.9, image: '🥖', imageUrl: '/frango-ranch.jpg', category: 'subs-30cm', active: true,
  },
  {
    id: 'sub-italiano-30', name: 'Italiano Premium 30cm',
    description: 'Carne suprema com requeijão, salaminho italiano, mussarela, rúcula, tomate e baconese',
    price: 52.9, image: '🥖', imageUrl: '/italiano-premium.jpg', category: 'subs-30cm', active: true,
    badge: { label: '⭐ Destaque', color: 'bg-amber-500' },
  },
  {
    id: 'sub-lombo-defumado-30', name: 'Lombo Defumado 30cm',
    description: 'Lombo, cheddar cremoso, bacon crocante, picles e molho barbecue',
    price: 52.9, image: '🥖', imageUrl: '/lombo-defumado.jpg', category: 'subs-30cm', active: true,
  },
  {
    id: 'sub-frango-mais-30', name: 'Frango Coma+ 30cm',
    description: 'Frango com cream cheese, mussarela, cebola caramelizada, mostarda com mel e barbecue',
    price: 52.9, image: '🥖', imageUrl: '/frango-coma.jpg', category: 'subs-30cm', active: true,
    badge: { label: '🆕 Novo', color: 'bg-green-500' },
  },
  {
    id: 'sub-ipanema-30', name: 'Ipanema 30cm',
    description: 'Carne suprema com cream cheese, mussarela, bacon, picles, baconese e barbecue',
    price: 52.9, image: '🥖', imageUrl: '/ipanema.jpg', category: 'subs-30cm', active: true,
  },
  // ── Cookies ─────────────────────────────────────────────────────────────────
  {
    id: 'cookie-caramelo', name: 'Cookie Caramelo Salgado',
    description: 'Cookie artesanal recheado com caramelo salgado, crocante por fora e macio por dentro',
    price: 16.0, image: '🍪', imageUrl: '/caramelo-salgado.jpg', category: 'cookies', active: true,
    badge: { label: '🔥 Favorito', color: 'bg-amber-500' },
  },
  {
    id: 'cookie-nutella', name: 'Cookie Nutella',
    description: 'Cookie artesanal recheado com Nutella cremosa, irresistível a cada mordida',
    price: 16.0, image: '🍪', imageUrl: '/nutela.jpg', category: 'cookies', active: true,
  },
  {
    id: 'cookie-kinder', name: 'Cookie Kinder Bueno',
    description: 'Cookie artesanal com recheio de Kinder Bueno e avelã, uma combinação incrível',
    price: 16.0, image: '🍪', imageUrl: '/kinder.jpg', category: 'cookies', active: true,
  },
  {
    id: 'cookie-ovomaltine', name: 'Cookie Ovomaltine',
    description: 'Cookie artesanal crocante com recheio de Ovomaltine, sabor único e marcante',
    price: 16.0, image: '🍪', imageUrl: '/ovo-maltine.jpg', category: 'cookies', active: true,
  },
  // ── Bebidas ─────────────────────────────────────────────────────────────────
  { id: 'coca-lata',         name: 'Coca-Cola Lata 350ml',               description: 'Refrigerante Coca-Cola gelado lata 350ml',               price: 8.0,  image: '🥤', imageUrl: '/coca-lata.png',         category: 'bebidas', active: true },
  { id: 'coca-zero-lata',    name: 'Coca-Cola Zero Lata 350ml',          description: 'Refrigerante Coca-Cola Zero Açúcar gelado lata 350ml',   price: 8.0,  image: '🥤', imageUrl: '/coca-zero-lata.png',    category: 'bebidas', active: true },
  { id: 'guarana-lata',      name: 'Guaraná Antarctica Lata 350ml',      description: 'Refrigerante Guaraná Antarctica gelado lata 350ml',      price: 8.0,  image: '🥤', imageUrl: '/guarana-lata.png',      category: 'bebidas', active: true },
  { id: 'guarana-zero-lata', name: 'Guaraná Antarctica Zero Lata 350ml', description: 'Refrigerante Guaraná Antarctica Zero gelado lata 350ml', price: 8.0,  image: '🥤', imageUrl: '/guarana-zero-lata.png', category: 'bebidas', active: true },
  { id: 'fanta-laranja-lata',name: 'Fanta Laranja Lata 350ml',           description: 'Refrigerante Fanta Laranja gelado lata 350ml',           price: 8.0,  image: '🥤', imageUrl: '/fanta-laranja.png',     category: 'bebidas', active: true },
  { id: 'fanta-uva-lata',    name: 'Fanta Uva 350ml',                    description: 'Refrigerante Fanta Uva gelado lata 350ml',               price: 8.0,  image: '🥤', imageUrl: '/fanta-uva.png',         category: 'bebidas', active: true },
  { id: 'coca-600',          name: 'Coca-Cola 600ml',                    description: 'Refrigerante Coca-Cola garrafa 600ml',                   price: 11.0, image: '🥤', imageUrl: '/coca-600.png',          category: 'bebidas', active: true },
  { id: 'coca-zero-600',     name: 'Coca-Cola Zero Açúcar 600ml',        description: 'Refrigerante Coca-Cola Zero Açúcar garrafa 600ml',       price: 11.0, image: '🥤', imageUrl: '/coca-zero-600.png',     category: 'bebidas', active: true },
  { id: 'guarana-600',       name: 'Guaraná Antarctica 600ml',           description: 'Refrigerante Guaraná Antarctica garrafa 600ml',          price: 11.0, image: '🥤', imageUrl: '/guarana-600.png',       category: 'bebidas', active: true },
  { id: 'guarana-zero-600',  name: 'Guaraná Antarctica Zero 600ml',      description: 'Refrigerante Guaraná Antarctica Zero garrafa 600ml',     price: 11.0, image: '🥤', imageUrl: '/guarana-zero-600.png',  category: 'bebidas', active: true },
  { id: 'h2oh-limoneto',     name: 'H2OH Limoneto 500ml',                description: 'H2OH sabor Limoneto 500ml',                              price: 11.0, image: '🥤', imageUrl: '/h2oh.png',              category: 'bebidas', active: true },
  // ── Saladas (bowls) ─────────────────────────────────────────────────────────
  // Acompanham um potinho de molho à escolha, incluído no preço.
  {
    id: 'salada-salmao-fresh', name: 'Salada Salmão Fresh',
    description: 'Alface americana, 150g de salmão em cubos, batata rústica, tomate-cereja, brócolis, cenoura, castanha de caju e gergelim. Acompanha 1 potinho de molho à escolha.',
    price: 35.9, image: '🥗', category: 'saladas', active: true,
    badge: { label: '⭐ Destaque', color: 'bg-amber-500' },
  },
  {
    id: 'salada-tilapia-premium', name: 'Salada Tilápia Premium',
    description: 'Alface americana, 150g de tilápia grelhada, ovos de codorna, batata rústica, cebola roxa, cenoura, tomate-cereja e provolone. Acompanha 1 potinho de molho à escolha.',
    price: 29.9, image: '🥗', category: 'saladas', active: true,
  },
  {
    id: 'salada-frango-tropical', name: 'Salada Frango Tropical',
    description: 'Alface americana, 150g de frango grelhado, mandioca cozida, manga, tomate-cereja, palmito, chips de abóbora e gergelim. Acompanha 1 potinho de molho à escolha.',
    price: 25.9, image: '🥗', category: 'saladas', active: true,
    badge: { label: '🆕 Novo', color: 'bg-green-500' },
  },
  { id: 'agua-sem-gas',      name: 'Água Mineral sem Gás 500ml',         description: 'Água mineral natural sem gás 500ml',                     price: 5.0,  image: '💧', imageUrl: '/agua-sem-gas.png',      category: 'bebidas', active: true },
  { id: 'agua-com-gas',      name: 'Água Mineral com Gás 500ml',         description: 'Água mineral com gás 500ml',                             price: 5.0,  image: '💧', imageUrl: '/agua-com-gas.png',      category: 'bebidas', active: true },
  { id: 'suco-manga',        name: 'Suco Del Valle Manga 290ml',         description: 'Suco Del Valle sabor Manga 290ml',                       price: 7.5,  image: '🧃', imageUrl: '/suco-manga.png',        category: 'bebidas', active: true },
  { id: 'suco-uva',          name: 'Suco Del Valle Uva 290ml',           description: 'Suco Del Valle sabor Uva 290ml',                         price: 7.5,  image: '🧃', imageUrl: '/suco-uva.png',          category: 'bebidas', active: true },
  // ── Combos ──────────────────────────────────────────────────────────────────
  // Lanche 15cm (R$27,90) + Cookie (R$16,00) + Refri lata (R$8,00) = R$51,90 → 5% OFF = R$49,30
  {
    id: 'combo-bacon-bbq', name: 'Combo Bacon com Barbecue',
    description: 'Sub Bacon com Barbecue 15cm + Cookie artesanal + Refrigerante lata 350ml — 5% de desconto',
    price: 49.3, image: '🥪', imageUrl: '/bacon-barbecue.jpg', category: 'combos', active: true,
    badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-lombo-especial', name: 'Combo Lombo Especial',
    description: 'Sub Lombo Especial 15cm + Cookie artesanal + Refrigerante lata 350ml — 5% de desconto',
    price: 49.3, image: '🥪', imageUrl: '/lombo-especial.jpg', category: 'combos', active: true,
    badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-frango-ranch', name: 'Combo Frango Ranch',
    description: 'Sub Frango Ranch 15cm + Cookie artesanal + Refrigerante lata 350ml — 5% de desconto',
    price: 49.3, image: '🥪', imageUrl: '/frango-ranch.jpg', category: 'combos', active: true,
    badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-italiano', name: 'Combo Italiano Premium',
    description: 'Sub Italiano Premium 15cm + Cookie artesanal + Refrigerante lata 350ml — 5% de desconto',
    price: 49.3, image: '🥪', imageUrl: '/italiano-premium.jpg', category: 'combos', active: true,
    badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-lombo-defumado', name: 'Combo Lombo Defumado',
    description: 'Sub Lombo Defumado 15cm + Cookie artesanal + Refrigerante lata 350ml — 5% de desconto',
    price: 49.3, image: '🥪', imageUrl: '/lombo-defumado.jpg', category: 'combos', active: true,
    badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-frango-mais', name: 'Combo Frango Coma+',
    description: 'Sub Frango Coma+ 15cm + Cookie artesanal + Refrigerante lata 350ml — 5% de desconto',
    price: 49.3, image: '🥪', imageUrl: '/frango-coma.jpg', category: 'combos', active: true,
    badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-ipanema', name: 'Combo Ipanema',
    description: 'Sub Ipanema 15cm + Cookie artesanal + Refrigerante lata 350ml — 5% de desconto',
    price: 49.3, image: '🥪', imageUrl: '/ipanema.jpg', category: 'combos', active: true,
    badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },

  // ── Combos Lanche + Refri ────────────────────────────────────────────────────
  // Lanche 15cm (R$27,90) + Refri lata (R$8,00) = R$35,90 → 5% OFF = R$34,10
  {
    id: 'combo-refri-bacon-bbq', name: 'Combo Bacon BBQ + Refri',
    description: 'Sub Bacon com Barbecue 15cm + Refrigerante lata 350ml — 5% de desconto',
    price: 34.1, image: '🥪', imageUrl: '/bacon-barbecue.jpg', category: 'combos', active: true,
    comboItems: ['refri'], badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-refri-lombo-especial', name: 'Combo Lombo Especial + Refri',
    description: 'Sub Lombo Especial 15cm + Refrigerante lata 350ml — 5% de desconto',
    price: 34.1, image: '🥪', imageUrl: '/lombo-especial.jpg', category: 'combos', active: true,
    comboItems: ['refri'], badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-refri-frango-ranch', name: 'Combo Frango Ranch + Refri',
    description: 'Sub Frango Ranch 15cm + Refrigerante lata 350ml — 5% de desconto',
    price: 34.1, image: '🥪', imageUrl: '/frango-ranch.jpg', category: 'combos', active: true,
    comboItems: ['refri'], badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-refri-italiano', name: 'Combo Italiano Premium + Refri',
    description: 'Sub Italiano Premium 15cm + Refrigerante lata 350ml — 5% de desconto',
    price: 34.1, image: '🥪', imageUrl: '/italiano-premium.jpg', category: 'combos', active: true,
    comboItems: ['refri'], badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-refri-lombo-defumado', name: 'Combo Lombo Defumado + Refri',
    description: 'Sub Lombo Defumado 15cm + Refrigerante lata 350ml — 5% de desconto',
    price: 34.1, image: '🥪', imageUrl: '/lombo-defumado.jpg', category: 'combos', active: true,
    comboItems: ['refri'], badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-refri-frango-mais', name: 'Combo Frango Coma+ + Refri',
    description: 'Sub Frango Coma+ 15cm + Refrigerante lata 350ml — 5% de desconto',
    price: 34.1, image: '🥪', imageUrl: '/frango-coma.jpg', category: 'combos', active: true,
    comboItems: ['refri'], badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
  {
    id: 'combo-refri-ipanema', name: 'Combo Ipanema + Refri',
    description: 'Sub Ipanema 15cm + Refrigerante lata 350ml — 5% de desconto',
    price: 34.1, image: '🥪', imageUrl: '/ipanema.jpg', category: 'combos', active: true,
    comboItems: ['refri'], badge: { label: '💰 5% OFF', color: 'bg-green-500' },
  },
]

// ─── UTILITIES ────────────────────────────────────────────────────────────────
const _currencyFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatCurrency = (v: number) => _currencyFmt.format(v)

export function generateOrderNumber(): string {
  return `MS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`
}

/**
 * Preço do sub montado.
 *
 * Recebe o cardápio porque a loja pode ter mudado preço de molho ou de
 * adicional no admin: cobrar pela tabela do código enquanto a tela mostra
 * outro valor é a pior falha possível aqui.
 */
export function calculateSubTotal(
  customization: SubCustomization,
  menu: Pick<typeof MENU, 'extras' | 'sauces' | 'freeSauces' | 'saucePrice'> = MENU,
): number {
  const extrasMap = new Map(menu.extras.map((e) => [e.key, e]))
  const saucesMap = new Map(menu.sauces.map((s) => [s.key, s]))
  const is15 = customization.size === '15cm'
  let total = is15 ? 25.9 : 37.9
  const extras = customization.extras ?? {}
  for (const [key, qty] of Object.entries(extras)) {
    if (qty > 0) {
      const e = extrasMap.get(key)
      if (e) total += (is15 ? e.price15cm : e.price30cm) * qty
    }
  }
  if (customization.cheeses.length > 1) {
    const cheeseExtraPrice = is15 ? 3 : 5
    total += cheeseExtraPrice * (customization.cheeses.length - 1)
  }
  // Os primeiros molhos são cortesia; a partir daí cada um é cobrado.
  const sauces = customization.sauces ?? []
  for (const key of sauces.slice(menu.freeSauces)) {
    total += saucesMap.get(key)?.price ?? menu.saucePrice
  }
  return total
}

// ─── Nomes dos ingredientes ──────────────────────────────────────────────────

/**
 * Nomes que vieram do catálogo editado pela loja.
 *
 * O carrinho, o WhatsApp e a comanda guardam só a CHAVE do ingrediente e
 * procuram o nome no cardápio do código. Um item criado no admin não está
 * lá, e sairia impresso como "picanha-grelhada". Este registro é preenchido
 * assim que o catálogo carrega e cobre esse buraco.
 */
const _nomesRegistrados = new Map<string, string>()

export function registrarNomesIngredientes(pares: Iterable<[string, string]>): void {
  for (const [chave, nome] of pares) if (nome) _nomesRegistrados.set(chave, nome)
}

const _nomesDoCodigo: Record<string, Map<string, string>> = {
  bread: new Map(MENU.breads.map((b) => [b.key, b.name])),
  meat: new Map(MENU.meats.map((m) => [m.key, m.name])),
  cheese: new Map(MENU.cheeses.map((c) => [c.key, c.name])),
  salad: new Map(MENU.salads.map((s) => [s.key, s.name])),
  sauce: new Map(MENU.sauces.map((s) => [s.key, s.name])),
  extra: new Map(MENU.extras.map((e) => [e.key, e.name])),
}

/** Nome de um ingrediente: o editado, senão o do código, senão a chave. */
export function nomeIngrediente(grupo: string, key: string): string {
  if (!key) return ''
  return _nomesRegistrados.get(`${grupo}:${key}`) ?? _nomesDoCodigo[grupo]?.get(key) ?? key
}

export function formatPaymentMethod(method: PaymentMethod): string {
  const map: Record<PaymentMethod, string> = {
    pix: 'PIX', 'cartao-credito': 'Cartão de Crédito',
    'cartao-debito': 'Cartão de Débito', dinheiro: 'Dinheiro',
  }
  return map[method] || method
}
