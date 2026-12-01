// Expedition Field Journal curated avatar colors with high white-text contrast
export const AVATAR_PALETTE = [
  '#2A9D8F', // Sea Teal
  '#D95D39', // Terracotta
  '#606C38', // Olive Moss
  '#3D5A80', // Expedition Navy
  '#8C4A32', // Canyon Rust
  '#5B6C8F', // Slate Blue
  '#7A5C3E', // Field Leather
  '#2F6F6D', // Deep Lagoon
  '#9E4770', // Desert Berry
  '#4A7C59', // Forest Pine
];

export function pickRandomAvatarColor() {
  const index = Math.floor(Math.random() * AVATAR_PALETTE.length);
  return AVATAR_PALETTE[index];
}
