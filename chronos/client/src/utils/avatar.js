export function getInitials(login = '') {
  const cleaned = String(login).trim();
  if (!cleaned) return 'EX';

  const parts = cleaned.split(/[\s_.-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return cleaned.slice(0, 2).toUpperCase();
}
