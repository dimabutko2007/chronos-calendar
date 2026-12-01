import { useThemeEra } from '../context/ThemeEraContext';

export default function EraBackground() {
  const { eras, eraIndex, theme } = useThemeEra();

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#141210] select-none pointer-events-none">
      {eras.map((era, idx) => (
        <img
          key={era.key}
          src={`/eras/day/${era.file}`}
          alt={era.name}
          loading={idx === eraIndex ? 'eager' : 'lazy'}
          style={{
            opacity: idx === eraIndex ? 1 : 0,
            transition: 'opacity 1.2s ease-in-out',
          }}
          className="fixed inset-0 w-full h-full object-cover"
        />
      ))}

      {/* Soft readability scrim; deeper in dark mode so daytime skies never dazzle */}
      <div
        className="fixed inset-0 transition-colors duration-700"
        style={{
          background:
            theme === 'dark'
              ? 'linear-gradient(180deg, rgba(10, 12, 18, 0.52) 0%, rgba(10, 12, 18, 0.45) 50%, rgba(10, 12, 18, 0.62) 100%)'
              : 'linear-gradient(180deg, rgba(28, 25, 23, 0.16) 0%, rgba(28, 25, 23, 0.08) 50%, rgba(28, 25, 23, 0.24) 100%)',
        }}
      />
    </div>
  );
}
