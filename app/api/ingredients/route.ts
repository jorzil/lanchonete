import { NextRequest, NextResponse } from 'next/server'
import { supabase, supabaseConfigured } from '@/lib/supabase'

// System row stored in customers table — no extra table needed
const SYSTEM_PHONE = '__ingredients_config__'

// `disabled` = acabou hoje. `edicoes`/`novos` = o cardápio que a loja montou
// por cima do cardápio do código (renomear, mudar preço, tirar, criar).
const DEFAULT_CONFIG = {
  disabled: [] as string[],
  edicoes: {} as Record<string, unknown>,
  novos: {} as Record<string, unknown[]>,
}

async function readFromDb() {
  const { data } = await supabase
    .from('customers')
    .select('address_reference')
    .eq('phone', SYSTEM_PHONE)
    .maybeSingle()
  if (data?.address_reference) {
    try { return JSON.parse(data.address_reference) } catch {}
  }
  return null
}

async function writeToDb(value: object) {
  await supabase.from('customers').upsert(
    { phone: SYSTEM_PHONE, name: '__system__', address_reference: JSON.stringify(value) },
    { onConflict: 'phone' }
  )
}

export async function GET() {
  if (!supabaseConfigured) {
    return NextResponse.json(DEFAULT_CONFIG)
  }
  const stored = await readFromDb()
  // Registro antigo só tinha `disabled`; completa o que falta para o cliente
  // não precisar checar campo por campo.
  return NextResponse.json({ ...DEFAULT_CONFIG, ...(stored ?? {}) })
}

export async function PATCH(req: NextRequest) {
  if (!supabaseConfigured) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 })
  }
  const body = await req.json()
  const atual = (await readFromDb()) ?? DEFAULT_CONFIG
  const objeto = (v: unknown, padrao: object) =>
    v && typeof v === 'object' && !Array.isArray(v) ? v : padrao

  // Cada campo que não veio fica como estava: assim uma tela que só mexe na
  // disponibilidade não apaga o cardápio que a loja editou na outra.
  const next = {
    disabled: Array.isArray(body.disabled) ? body.disabled : (atual.disabled ?? []),
    edicoes: objeto(body.edicoes, objeto(atual.edicoes, {})),
    novos: objeto(body.novos, objeto(atual.novos, {})),
    updatedAt: new Date().toISOString(),
  }
  await writeToDb(next)
  return NextResponse.json(next)
}
