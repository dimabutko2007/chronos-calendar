export const ERAS = [
  { id: 0, key: 'mesozoic', name: 'Mesozoic Era', period: '252–66M years ago', file: '01-mesozoic.webp' },
  { id: 1, key: 'ice-age', name: 'Ice Age', period: '2.5M–11k years ago', file: '02-ice-age.webp' },
  { id: 2, key: 'egypt', name: 'Ancient Egypt', period: '3rd millennium BCE', file: '03-ancient-egypt.webp' },
  { id: 3, key: 'antiquity', name: 'Antiquity', period: '5th century BCE', file: '04-antiquity.webp' },
  { id: 4, key: 'middle-ages', name: 'Middle Ages', period: '12th century', file: '05-middle-ages.webp' },
  { id: 5, key: 'discovery', name: 'Age of Discovery', period: '16th century', file: '06-age-of-discovery.webp' },
  { id: 6, key: 'industrial', name: 'Industrial Era', period: '19th century', file: '07-industrial-era.webp' },
  { id: 7, key: 'art-deco', name: 'Art Deco Era', period: '20th century', file: '08-art-deco.webp' },
  { id: 8, key: 'modern', name: 'Modern World', period: '21st century', file: '09-modern-world.webp' },
  { id: 9, key: 'future', name: 'Future Earth', period: 'future?', file: '10-future-earth.webp' },
];

export function getHourlyEraIndex(date = new Date()) {
  return date.getHours() % ERAS.length;
}
