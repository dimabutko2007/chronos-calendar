/**
 * Extracts 1 or 2 uppercase initials from a user's login/nickname.
 * - Multi-word (separated by space, underscore, hyphen, or dot): first letter of first 2 words.
 * - Single word: first 2 letters (or 1 if length is 1).
 */
export function getInitials(login = '') {
  const cleaned = String(login).trim();
  if (!cleaned) return 'EX';

  const parts = cleaned.split(/[\s_.-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return cleaned.slice(0, 2).toUpperCase();
}
