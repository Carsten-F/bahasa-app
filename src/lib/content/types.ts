export type Card = {
  id: string
  ms: string
  de: string
  emoji: string
  beispiel_ms: string
  beispiel_de: string
  alt?: string[]
  hinweis?: string
  tags?: string[]
}

export type Choice = { ms: string; de: string; correct: boolean }

export type RoleplayLine = {
  speaker: 'app' | 'user'
  ms: string
  de: string
  choices?: Choice[]
}

export type Unit = {
  id: string
  stufe: 1 | 2
  order: number
  title: string
  cards: Card[]
  roleplay: { title: string; lines: RoleplayLine[] }
}
