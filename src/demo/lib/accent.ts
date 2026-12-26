export type AccentKey = 'blue' | 'cyan' | 'violet' | 'amber' | 'slate' | 'pink' | 'green' | 'red';

export const ACCENTS: Record<AccentKey, { hex: string; rgb: string }> = {
  blue: { hex: '#60a5ff', rgb: '96, 165, 255' },
  cyan: { hex: '#45e0d6', rgb: '69, 224, 214' },
  violet: { hex: '#a78bfa', rgb: '167, 139, 250' },
  amber: { hex: '#ffc266', rgb: '255, 194, 102' },
  slate: { hex: '#8497bd', rgb: '132, 151, 189' },
  pink: { hex: '#ff62aa', rgb: '255, 98, 170' },
  green: { hex: '#6ef2a8', rgb: '110, 242, 168' },
  red: { hex: '#ff6b7a', rgb: '255, 107, 122' },
};
