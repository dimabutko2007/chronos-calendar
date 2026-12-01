import { getInitials } from '../utils/avatar';

const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-sm',
  lg: 'w-12 h-12 text-base',
};

export default function Avatar({ login, color = '#2A9D8F', size = 'md', className = '' }) {
  const initials = getInitials(login);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <div
      title={login}
      aria-label={login}
      style={{ backgroundColor: color || '#2A9D8F' }}
      className={`${sizeClass} ${className} rounded-full inline-flex items-center justify-center font-display font-bold text-white tracking-wide shrink-0 shadow-sm border border-white/25 select-none`}
    >
      {initials}
    </div>
  );
}
