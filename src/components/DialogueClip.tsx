import React from 'react';
import type { Asset, Clip } from '../lib/timeline-schema';
import { SourceVisual } from './SourceVisual';

/** A-roll: the speaker's authorized visual material, muted (audio from radio edit). */
export const DialogueClip: React.FC<{ asset: Asset; clip: Clip; opacity?: number }> = (props) => (
  <SourceVisual {...props} />
);
