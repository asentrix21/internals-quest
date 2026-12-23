import type { ComponentType } from 'react'
import type { SimId, SimProps } from '../types.ts'
import { HashMapSim } from './HashMapSim.tsx'
import { RaceSim } from './RaceSim.tsx'
import { HeapSim } from './HeapSim.tsx'
import { LruSim } from './LruSim.tsx'
import { IndexSim } from './IndexSim.tsx'
import { BTreeSim } from './BTreeSim.tsx'
import { WalSim } from './WalSim.tsx'
import { BucketSim } from './BucketSim.tsx'
import { RingSim } from './RingSim.tsx'

export const SIMS: Record<SimId, ComponentType<SimProps>> = {
  hashmap: HashMapSim,
  race: RaceSim,
  heap: HeapSim,
  lru: LruSim,
  index: IndexSim,
  btree: BTreeSim,
  wal: WalSim,
  bucket: BucketSim,
  ring: RingSim,
}
