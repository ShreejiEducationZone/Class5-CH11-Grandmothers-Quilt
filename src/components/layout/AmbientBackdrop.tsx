import React from 'react';
import { TopicId } from '../../types';

export type AuraTheme =
  | 'sky'
  | 'rose'
  | 'mint'
  | 'lavender'
  | 'peach'
  | 'aqua'
  | 'coral'
  | 'indigo'
  | 'teal'
  | 'amber';

const AURA_THEMES: AuraTheme[] = [
  'sky',
  'rose',
  'mint',
  'lavender',
  'peach',
  'aqua',
  'coral',
  'indigo',
  'teal',
  'amber',
];

export function getAuraThemeForTopic(topicId: TopicId): AuraTheme {
  const num = Number.parseInt(topicId.replace('page-', ''), 10);
  if (Number.isNaN(num) || num < 1) return 'sky';
  return AURA_THEMES[(num - 1) % AURA_THEMES.length];
}

export const AmbientBackdrop: React.FC<{ topicId: TopicId }> = ({ topicId }) => {
  const activeTheme = getAuraThemeForTopic(topicId);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f5f6f8]"
      aria-hidden="true"
    >
      {AURA_THEMES.map((theme) => (
        <div
          key={theme}
          className={`absolute inset-0 bg-soft-aura bg-soft-aura-${theme} ${
            activeTheme === theme ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-soft-grid" />
    </div>
  );
};
