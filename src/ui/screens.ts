import { AccessoryType, PlayerAppearance, Role } from '../game/types';

export interface SaveProgress {
  completedLevels: number[];
  unlockAll: boolean;
  profiles: Record<Role, PlayerAppearance>;
}

export const DEFAULT_GIRL: PlayerAppearance = {
  name: 'Sen',
  hairColor: '#5c374c',
  outfitColor: '#ff8fab',
  skinColor: '#ffdcc8',
  accessory: 'bow'
};

export const DEFAULT_BOY: PlayerAppearance = {
  name: 'Ben',
  hairColor: '#3a2e39',
  outfitColor: '#72b5e8',
  skinColor: '#f7d1ba',
  accessory: 'scarf'
};

export const HAIR_COLORS = ['#3a2e39', '#5c374c', '#8d5524', '#d4a373', '#f4d35e', '#e07a5f', '#cdb4db'];
export const OUTFIT_COLORS = ['#ff8fab', '#ff6b9d', '#72b5e8', '#4ea8de', '#80ed99', '#ffd166', '#b388eb'];
export const SKIN_COLORS = ['#ffe5d9', '#ffdcc8', '#f7d1ba', '#e6b89c', '#c68b59'];
export const ACCESSORIES: Array<{ id: AccessoryType; label: string }> = [
  { id: 'none', label: 'Sade' },
  { id: 'bow', label: '🎀 Fiyonk' },
  { id: 'catEars', label: '🐱 Kedi Kulağı' },
  { id: 'flowerCrown', label: '🌸 Çiçek Taç' },
  { id: 'beret', label: '🎨 Bere' },
  { id: 'beanie', label: '🧶 Örgü Şapka' },
  { id: 'glasses', label: '👓 Gözlük' },
  { id: 'scarf', label: '🧣 Atkı' },
  { id: 'headphones', label: '🎧 Kulaklık' }
];

export function loadProgress(): SaveProgress {
  try {
    const raw = localStorage.getItem('kk_progress_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveProgress>;
      return {
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        unlockAll: Boolean(parsed.unlockAll),
        profiles: {
          girl: { ...DEFAULT_GIRL, ...(parsed.profiles?.girl ?? {}) },
          boy: { ...DEFAULT_BOY, ...(parsed.profiles?.boy ?? {}) }
        }
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    completedLevels: [],
    unlockAll: false,
    profiles: {
      girl: { ...DEFAULT_GIRL },
      boy: { ...DEFAULT_BOY }
    }
  };
}

export function saveProgress(progress: SaveProgress): void {
  try {
    localStorage.setItem('kk_progress_v1', JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
