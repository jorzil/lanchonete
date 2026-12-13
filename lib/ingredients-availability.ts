'use client'

// Disponibilidade de ingredientes do "Monte Seu Sub" e do "Monte Sua Salada".
// Cada item é identificado por uma chave namespaced: `categoria:key`
// (ex: "meat:carne-suprema", "salad:alface"). Quando uma chave está na lista
// de "disabled", o ingrediente não aparece para o cliente montar.

export type IngredientCategory = 'bread' | 'meat' | 'cheese' | 'salad' | 'sauce' | 'extra' | 'bowl'

export function ingKey(cat: IngredientCategory, key: string): string {
  return `${cat}:${key}`
}

/**
 * Chave de uma opção do montador de salada.
 *
 * A salada tem grupos configuráveis, e dois grupos podem ter opções de mesmo
 * nome (batata rústica aparece em "ingredientes" e em "turbine"). Por isso a
 * chave carrega o grupo: desligar a batata dos adicionais não pode apagar a
 * batata dos ingredientes inclusos.
 */
export function bowlIngKey(grupoId: string, opcaoId: string): string {
  return ingKey('bowl', `${grupoId}:${opcaoId}`)
}

export async function fetchDisabledIngredients(): Promise<Set<string>> {
  try {
    const res = await fetch('/api/ingredients', { cache: 'no-store' })
    if (res.ok) {
      const data = await res.json()
      return new Set<string>(Array.isArray(data.disabled) ? data.disabled : [])
    }
  } catch {}
  return new Set<string>()
}

export async function patchDisabledIngredients(disabled: string[]): Promise<string[]> {
  try {
    const res = await fetch('/api/ingredients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disabled }),
    })
    if (res.ok) {
      const data = await res.json()
      return Array.isArray(data.disabled) ? data.disabled : disabled
    }
  } catch {}
  return disabled
}
