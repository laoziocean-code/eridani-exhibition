import type { SpoilerCode } from '../types/exhibition';

const RANK: Record<SpoilerCode, number> = {
  S0: 0,
  S1: 1,
  S2: 2,
  S3: 3,
};

export function spoilerRank(code?: string): number {
  if (!code) return 0;
  return RANK[code as SpoilerCode] ?? 0;
}

export function isSpoilerLocked(itemCode: string | undefined, currentGate: SpoilerCode): boolean {
  return spoilerRank(itemCode) > spoilerRank(currentGate);
}

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
