import {
  Church,
  Flag,
  Flame,
  Hammer,
  Heart,
  Medal,
  MoonStar,
  PartyPopper,
  Snowflake,
  Sparkles,
  Sprout,
  Star,
  Sun,
} from 'lucide-react';

const ICONS = {
  church: Church,
  flag: Flag,
  flame: Flame,
  hammer: Hammer,
  heart: Heart,
  medal: Medal,
  'moon-star': MoonStar,
  party: PartyPopper,
  snowflake: Snowflake,
  sparkles: Sparkles,
  sprout: Sprout,
  star: Star,
  sun: Sun,
};

export default function HolidayIcon({ icon, className = 'w-3 h-3' }) {
  const Icon = ICONS[icon] || Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}
