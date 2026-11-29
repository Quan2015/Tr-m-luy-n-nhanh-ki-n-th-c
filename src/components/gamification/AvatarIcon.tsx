import {
  BookOpen,
  Brain,
  Compass,
  Flame,
  GraduationCap,
  Rocket,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { AvatarId } from '../../types';
import { AVATAR_PRESETS } from '../../utils/gamificationEngine';

interface AvatarIconProps {
  avatarId: AvatarId;
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarIcon({ avatarId, size = 'md' }: AvatarIconProps) {
  const preset = AVATAR_PRESETS.find((p) => p.id === avatarId) ?? AVATAR_PRESETS[0];

  const boxClass =
    size === 'sm'
      ? 'w-9 h-9 rounded-lg'
      : size === 'lg'
        ? 'w-16 h-16 rounded-2xl'
        : 'w-12 h-12 rounded-xl';
  const iconClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';

  const renderIcon = () => {
    switch (avatarId) {
      case 'rocket':
        return <Rocket className={iconClass} />;
      case 'compass':
        return <Compass className={iconClass} />;
      case 'brain':
        return <Brain className={iconClass} />;
      case 'flame':
        return <Flame className={iconClass} />;
      case 'trophy':
        return <Trophy className={iconClass} />;
      case 'book':
        return <BookOpen className={iconClass} />;
      case 'spark':
        return <Sparkles className={iconClass} />;
      case 'scholar':
      default:
        return <GraduationCap className={iconClass} />;
    }
  };

  return (
    <div
      className={`${boxClass} ${preset.bgClass} ${preset.textClass} flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {renderIcon()}
    </div>
  );
}
