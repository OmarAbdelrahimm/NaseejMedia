import React from 'react';
import type { Asset, Clip } from '../lib/timeline-schema';
import { SourceVisual } from './SourceVisual';

/**
 * B-roll: illustrative/contextual/metaphorical/evidentiary footage over continuing
 * dialogue audio. Must contribute meaning (core creative rule). Muted visual only.
 */
export const BRoll: React.FC<{ asset: Asset; clip: Clip; opacity?: number }> = (props) => (
  <SourceVisual {...props} />
);
