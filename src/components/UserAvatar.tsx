import { useState } from 'react';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  sizeClass?: string;
}

export function UserAvatar({
  name,
  avatarUrl,
  sizeClass = 'w-10 h-10',
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'PT';

  if (!avatarUrl || imgError) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} rounded-full bg-[#269B70] text-white font-display font-semibold text-xs flex items-center justify-center shrink-0 select-none`}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={`${name} profile avatar`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${sizeClass} rounded-full object-cover border border-[#E5E9E5] dark:border-[#323C38] shrink-0`}
    />
  );
}
