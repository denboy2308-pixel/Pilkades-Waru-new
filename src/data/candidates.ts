import type { Candidate, CandidateId, TpsId } from '../types/realCount';

export const TPS_IDS: readonly TpsId[] = [1, 2, 3, 4, 5] as const;
export const CANDIDATE_IDS: readonly CandidateId[] = [1, 2, 3, 4, 5] as const;
export const TOTAL_DPT = 5230;

/**
 * Daftar resmi 5 kandidat.
 * Foto profil masing-masing kandidat disimpan di /public/assets/candidates/
 * sehingga sangat mudah diganti kapan saja dengan menimpa file gambar atau mengubah photoUrl.
 */
export const CANDIDATES: readonly Candidate[] = [
  {
    id: 1,
    numberLabel: 'No. 1',
    name: 'WAHYONO',
    photoUrl: '/assets/candidates/calon-1.png',
    initials: 'WY',
    accentColor: '#C8102E',
  },
  {
    id: 2,
    numberLabel: 'No. 2',
    name: 'IWAN PRAYITNO',
    photoUrl: '/assets/candidates/calon-2.png',
    initials: 'IP',
    accentColor: '#0F2140',
  },
  {
    id: 3,
    numberLabel: 'No. 3',
    name: 'PURWANTO',
    photoUrl: '/assets/candidates/calon-3.png',
    initials: 'PW',
    accentColor: '#1E40AF',
  },
  {
    id: 4,
    numberLabel: 'No. 4',
    name: 'MARYONO',
    photoUrl: '/assets/candidates/calon-4.png',
    initials: 'MY',
    accentColor: '#991B1B',
  },
  {
    id: 5,
    numberLabel: 'No. 5',
    name: 'Drs. H. SUDARTO',
    photoUrl: '/assets/candidates/calon-5.png',
    initials: 'SD',
    accentColor: '#334155',
  },
] as const;

export const TPS_LABELS: Record<TpsId, string> = {
  1: 'TPS 1',
  2: 'TPS 2',
  3: 'TPS 3',
  4: 'TPS 4',
  5: 'TPS 5',
};
