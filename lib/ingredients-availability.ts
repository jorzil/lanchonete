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

// Quem lê e grava a lista é `lib/ingredients-catalog.ts`, junto com o resto do
// cardápio editado pela loja: duas portas para o mesmo registro acabariam
// discordando uma da outra.
