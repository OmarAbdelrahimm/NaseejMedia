import type { Timeline } from './timeline-schema';

/**
 * Minimal valid placeholder timeline so Remotion Studio opens without input props.
 * Real renders always pass a validated episode timeline via scripts/render.ts.
 * Contains only original editorial placeholder text — no source quotations.
 */
export const defaultTimeline: Timeline = {
  episode: {
    id: 'DEFAULT',
    titleAr: 'نسيج — معاينة',
    fps: 30,
    width: 1920,
    height: 1080,
    durationInFrames: 90,
    form: 'manifesto',
    thesisAr: 'معاينة افتراضية للبنية التحتية',
  },
  assets: [
    {
      id: 'brand-emblem',
      kind: 'image',
      src: 'assets/brand/derived/emblem_bug_120.png',
      rights: 'owned',
      provenance: 'NASEEJ brand kit',
    },
  ],
  speakers: [],
  tracks: [{ id: 'v1', kind: 'video', role: 'dialogue' }],
  clips: [
    {
      id: 'card-1',
      trackId: 'v1',
      assetId: 'brand-emblem',
      kind: 'card',
      timelineInFrames: 0,
      durationInFrames: 60,
      sourceInFrames: 0,
      textAr: 'أصوات متعددة.. ومعنى واحد.',
      editorial: true,
    },
    {
      id: 'outro-1',
      trackId: 'v1',
      assetId: 'brand-emblem',
      kind: 'outro',
      timelineInFrames: 60,
      durationInFrames: 30,
      sourceInFrames: 0,
    },
  ],
  semanticLinks: [],
  musicCues: [],
};
