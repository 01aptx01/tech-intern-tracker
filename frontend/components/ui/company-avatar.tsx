'use client';

const AVATAR_PALETTES = [
  'bg-[#1E4F9A] text-white',
  'bg-[#0D6E52] text-white',
  'bg-[#2D6E68] text-white',
  'bg-[#5B45C7] text-white',
  'bg-[#B84A24] text-white',
  'bg-[#186A42] text-white',
  'bg-[#7A3F8E] text-white',
  'bg-[#2E5D75] text-white',
] as const;

export function getCompanyInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return '??';
  const words = cleaned
    .replace(/[().,/\\-_]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    const first = Array.from(words[0])[0] ?? '';
    const second = Array.from(words[1])[0] ?? '';
    return `${first}${second}`.toUpperCase();
  }
  const chars = Array.from(words[0]);
  return chars.slice(0, 2).join('').toUpperCase();
}

function getPaletteIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return hash % AVATAR_PALETTES.length;
}

export interface CompanyAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses: Record<NonNullable<CompanyAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 rounded-[8px] text-[11px]',
  md: 'w-10 h-10 rounded-[10px] text-[13px]',
  lg: 'w-12 h-12 rounded-[12px] text-[16px]',
};

export function CompanyAvatar({
  name,
  size = 'md',
  className = '',
}: CompanyAvatarProps) {
  const initials = getCompanyInitials(name);
  const palette = AVATAR_PALETTES[getPaletteIndex(name)];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center font-semibold tracking-tight shrink-0 select-none ${sizeClasses[size]} ${palette} ${className}`.trim()}
    >
      {initials}
    </span>
  );
}
