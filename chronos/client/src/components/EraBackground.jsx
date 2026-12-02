import { useThemeEra } from '../context/ThemeEraContext';

export default function EraBackground() {
  const { eras, eraIndex, theme } = useThemeEra();

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#141210] select-none pointer-events-none">
      {eras.map((era, idx) => {
        const isCurrentEra = idx === eraIndex;
        return (
          <div key={era.key}>
            <img
              src={`/eras/day/${era.dayFile}`}
              alt={`${era.name} (Day)`}
              loading={isCurrentEra && theme === 'light' ? 'eager' : 'lazy'}
              style={{
                opacity: isCurrentEra && theme === 'light' ? 1 : 0,
                transition: 'opacity 1.2s ease-in-out',
              }}
              className="fixed inset-0 w-full h-full object-cover"
            />
            <img
              src={`/eras/night/${era.nightFile}`}
              alt={`${era.name} (Night)`}
              loading={isCurrentEra && theme === 'dark' ? 'eager' : 'lazy'}
              style={{
                opacity: isCurrentEra && theme === 'dark' ? 1 : 0,
                transition: 'opacity 1.2s ease-in-out',
              }}
              className="fixed inset-0 w-full h-full object-cover"
            />
          </div>
        );
      })}

      {/* Light edge readability scrim preserving both day and night artwork vibrancy */}
      <div
        className="fixed inset-0 transition-colors duration-700"
        style={{
          background:
            theme === 'dark'
              ? 'linear-gradient(180deg, rgba(10, 12, 18, 0.22) 0%, rgba(10, 12, 18, 0.12) 50%, rgba(10, 12, 18, 0.28) 100%)'
              : 'linear-gradient(180deg, rgba(28, 25, 23, 0.16) 0%, rgba(28, 25, 23, 0.08) 50%, rgba(28, 25, 23, 0.24) 100%)',
        }}
      />
    </div>
  );
}
