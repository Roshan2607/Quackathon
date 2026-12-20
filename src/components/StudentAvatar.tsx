import React from 'react';

export interface StudentAvatarProps {
  uid?: string | null;
  name?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StudentAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-lg',
};

function getInitials(name?: string | null): string {
  const cleaned = (name ?? '')
    .replace(/\[Dev Test\]/gi, '')
    .replace(/\(Synthetic Demo\)/gi, '')
    .trim();
  if (!cleaned) return 'S';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Neutral minimalist initials avatar placeholder (no animal or logo artwork).
 */
export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  name,
  size = 'sm',
  className = '',
}) => {
  const initials = getInitials(name);
  const label = name ? `${name} avatar` : 'Student avatar';

  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex items-center justify-center rounded-full border border-[#e2dbcf] bg-[#f3efe6] text-[#4d4634] font-semibold leading-none tracking-tight overflow-hidden shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {initials}
    </span>
  );
};
