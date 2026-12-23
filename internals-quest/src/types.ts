export type TrackId = 'java' | 'spring' | 'ds' | 'db' | 'sd'

export type SimId =
  | 'hashmap'
  | 'race'
  | 'heap'
  | 'lru'
  | 'index'
  | 'btree'
  | 'wal'
  | 'bucket'
  | 'ring'

export interface Question {
  q: string
  code?: string
  options: string[]
  answer: number
  explain: string
}

export interface Level {
  id: string
  track: TrackId
  module: string
  title: string
  blurb: string
  lesson: string[]
  rails?: string
  sim?: SimId
  mission?: string
  quiz?: Question[] // inline for the original levels; newer tracks load theirs from <module>.quiz.ts
  quizSize?: number
}

export interface Module {
  id: string
  track: TrackId
  title: string
  summary: string
  planned: string[]
}

export interface Track {
  id: TrackId
  title: string
  tagline: string
  icon: string
}

export interface SimProps {
  onGoal: () => void
}
