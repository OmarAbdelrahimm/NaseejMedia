/**
 * NASEEJ timeline contract — schema-validated, frame-accurate edit specification.
 * Master directive §3: asset IDs, speaker IDs, source in/out, timeline in/out
 * (integer frames), audio settings, captions, transition and B-roll cues.
 *
 * Episode data lives in episodes/<id>/timeline/*.json and is validated against
 * this schema before any audio or visual production. Reusable code never hardcodes
 * episode content.
 */
import { z } from 'zod';

export const RightsStatus = z.enum([
  'owned',
  'licensed',
  'public-domain',
  'reviewed-exception',
  'pending',
  'rejected',
  'placeholder', // original/synthetic smoke-test material only
]);
export type RightsStatus = z.infer<typeof RightsStatus>;

export const EditorialForm = z.enum([
  'conversation',
  'human-story',
  'debate',
  'manifesto',
  'visual-essay',
  'hybrid',
]);

export const AssetSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['video', 'audio', 'image']),
  /** Path relative to the repository root, resolved via staticFile at render time. */
  src: z.string().min(1),
  /** Known source trim window (integer frames at episode fps). Optional for images. */
  sourceInFrames: z.number().int().nonnegative().optional(),
  sourceOutFrames: z.number().int().nonnegative().optional(),
  rights: RightsStatus,
  provenance: z.string().optional(),
  placeholder: z.boolean().optional(),
});
export type Asset = z.infer<typeof AssetSchema>;

export const SpeakerSchema = z.object({
  id: z.string().min(1),
  nameAr: z.string().min(1),
  nameEn: z.string().optional(),
  role: z.string().optional(),
  sourceId: z.string().optional(),
});
export type Speaker = z.infer<typeof SpeakerSchema>;

export const CaptionSchema = z.object({
  startFrame: z.number().int().nonnegative(),
  endFrame: z.number().int().nonnegative(),
  textAr: z.string().min(1),
  speakerId: z.string().optional(),
});
export type Caption = z.infer<typeof CaptionSchema>;

export const AudioSettingsSchema = z.object({
  gainDb: z.number().min(-60).max(24).optional(),
  fadeInFrames: z.number().int().nonnegative().optional(),
  fadeOutFrames: z.number().int().nonnegative().optional(),
  muted: z.boolean().optional(),
  /** Duck this clip's gain when another track is active (radio-edit stage). */
  duckUnderTrackId: z.string().optional(),
  duckAmountDb: z.number().min(-40).max(0).optional(),
});
export type AudioSettings = z.infer<typeof AudioSettingsSchema>;

export const TransitionType = z.enum([
  'cut',
  'dissolve',
  'j-cut',
  'l-cut',
  'match-cut',
  'graphic-match',
  'audio-bridge',
]);

export const TransitionSchema = z.object({
  type: TransitionType,
  durationFrames: z.number().int().nonnegative(),
  /** Every cut must have a reason (core creative rule). */
  reason: z.string().min(1),
});
export type Transition = z.infer<typeof TransitionSchema>;

export const LowerThirdSchema = z.object({
  nameAr: z.string().min(1),
  contextAr: z.string().optional(),
  showForFrames: z.number().int().positive(),
});

export const MotionSchema = z.object({
  type: z.enum(['static', 'ken-burns', 'pan']),
  /** Normalized 0..1 anchor drift; restrained by default (master directive §9). */
  fromScale: z.number().min(0.5).max(3).optional(),
  toScale: z.number().min(0.5).max(3).optional(),
  fromX: z.number().min(-1).max(1).optional(),
  toX: z.number().min(-1).max(1).optional(),
  fromY: z.number().min(-1).max(1).optional(),
  toY: z.number().min(-1).max(1).optional(),
  reason: z.string().optional(),
});

export const ClipKind = z.enum([
  'a-roll',
  'b-roll',
  'vo',
  'music',
  'sfx',
  'card',
  'typography',
  'outro',
]);

export const ClipSchema = z.object({
  id: z.string().min(1),
  trackId: z.string().min(1),
  assetId: z.string().min(1),
  speakerId: z.string().optional(),
  kind: ClipKind,
  /** Integer frames on the episode timeline. */
  timelineInFrames: z.number().int().nonnegative(),
  durationInFrames: z.number().int().positive(),
  /** Integer frames within the source asset. */
  sourceInFrames: z.number().int().nonnegative(),
  audio: AudioSettingsSchema.optional(),
  captions: z.array(CaptionSchema).optional(),
  transitionIn: TransitionSchema.optional(),
  lowerThird: LowerThirdSchema.optional(),
  motion: MotionSchema.optional(),
  /** Editorial text for card/typography clips (original narration, not a quote). */
  textAr: z.string().optional(),
  /** Marks this clip as original editorial narration rather than a source quote. */
  editorial: z.boolean().optional(),
});
export type Clip = z.infer<typeof ClipSchema>;

export const SemanticRelationship = z.enum([
  'completes',
  'explains',
  'challenges',
  'evidence',
  'illustrates',
  'reframes',
]);

export const SemanticLinkSchema = z.object({
  fromClipId: z.string().min(1),
  toClipId: z.string().min(1),
  relationship: SemanticRelationship,
  outgoingPhraseAr: z.string(),
  incomingPhraseAr: z.string(),
  rationaleAr: z.string(),
  riskAr: z.string().optional(),
  bridge: z.string().optional(),
});
export type SemanticLink = z.infer<typeof SemanticLinkSchema>;

export const TrackSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['video', 'audio']),
  role: z.enum(['dialogue', 'music', 'sfx', 'ambience', 'vo', 'master']),
});

export const MusicCueSchema = z.object({
  id: z.string().min(1),
  assetId: z.string().min(1),
  startFrame: z.number().int().nonnegative(),
  endFrame: z.number().int().nonnegative(),
  intentAr: z.string(),
  gainDb: z.number().optional(),
});

export const EpisodeMetaSchema = z.object({
  id: z.string().min(1),
  titleAr: z.string().min(1),
  titleEn: z.string().optional(),
  fps: z.number().int().min(1).max(120),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  durationInFrames: z.number().int().positive(),
  form: EditorialForm,
  thesisAr: z.string().optional(),
  /** Radio-edit master audio asset id; visual master plays this single track. */
  masterAudioAssetId: z.string().optional(),
  reviewOnly: z.boolean().optional(),
});

export const TimelineSchema = z
  .object({
    episode: EpisodeMetaSchema,
    assets: z.array(AssetSchema),
    speakers: z.array(SpeakerSchema),
    tracks: z.array(TrackSchema),
    clips: z.array(ClipSchema),
    semanticLinks: z.array(SemanticLinkSchema).default([]),
    musicCues: z.array(MusicCueSchema).default([]),
  })
  .superRefine((tl, ctx) => {
    const assetIds = new Set(tl.assets.map((a) => a.id));
    const speakerIds = new Set(tl.speakers.map((s) => s.id));
    const trackIds = new Set(tl.tracks.map((t) => t.id));
    const clipIds = new Set(tl.clips.map((c) => c.id));
    const dur = tl.episode.durationInFrames;

    if (assetIds.size !== tl.assets.length) {
      ctx.addIssue({ code: 'custom', message: 'Duplicate asset ids' });
    }
    if (clipIds.size !== tl.clips.length) {
      ctx.addIssue({ code: 'custom', message: 'Duplicate clip ids' });
    }

    tl.clips.forEach((c, i) => {
      if (!assetIds.has(c.assetId)) {
        ctx.addIssue({ code: 'custom', message: `clip ${c.id}: unknown assetId ${c.assetId}`, path: ['clips', i] });
      }
      if (!trackIds.has(c.trackId)) {
        ctx.addIssue({ code: 'custom', message: `clip ${c.id}: unknown trackId ${c.trackId}`, path: ['clips', i] });
      }
      if (c.speakerId && !speakerIds.has(c.speakerId)) {
        ctx.addIssue({ code: 'custom', message: `clip ${c.id}: unknown speakerId ${c.speakerId}`, path: ['clips', i] });
      }
      if (c.timelineInFrames + c.durationInFrames > dur) {
        ctx.addIssue({ code: 'custom', message: `clip ${c.id}: exceeds episode duration`, path: ['clips', i] });
      }
      const asset = tl.assets.find((a) => a.id === c.assetId);
      if (asset?.sourceOutFrames !== undefined && c.sourceInFrames + c.durationInFrames > asset.sourceOutFrames) {
        ctx.addIssue({ code: 'custom', message: `clip ${c.id}: source trim exceeds asset window`, path: ['clips', i] });
      }
      c.captions?.forEach((cap, j) => {
        if (cap.endFrame <= cap.startFrame) {
          ctx.addIssue({ code: 'custom', message: `clip ${c.id} caption ${j}: end <= start`, path: ['clips', i, 'captions', j] });
        }
        if (cap.startFrame < c.timelineInFrames || cap.endFrame > c.timelineInFrames + c.durationInFrames) {
          ctx.addIssue({ code: 'custom', message: `clip ${c.id} caption ${j}: outside clip bounds`, path: ['clips', i, 'captions', j] });
        }
      });
    });

    // No overlapping clips on the same track (transitions are expressed via transitionIn).
    const byTrack = new Map<string, Clip[]>();
    for (const c of tl.clips) {
      const arr = byTrack.get(c.trackId) ?? [];
      arr.push(c);
      byTrack.set(c.trackId, arr);
    }
    for (const [trackId, arr] of byTrack) {
      const sorted = [...arr].sort((a, b) => a.timelineInFrames - b.timelineInFrames);
      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const cur = sorted[i];
        if (cur.timelineInFrames < prev.timelineInFrames + prev.durationInFrames) {
          ctx.addIssue({ code: 'custom', message: `track ${trackId}: overlap between ${prev.id} and ${cur.id}` });
        }
      }
    }

    tl.semanticLinks.forEach((l, i) => {
      if (!clipIds.has(l.fromClipId) || !clipIds.has(l.toClipId)) {
        ctx.addIssue({ code: 'custom', message: `semanticLink ${i}: references unknown clip`, path: ['semanticLinks', i] });
      }
    });

    if (tl.episode.masterAudioAssetId && !assetIds.has(tl.episode.masterAudioAssetId)) {
      ctx.addIssue({ code: 'custom', message: 'masterAudioAssetId references unknown asset' });
    }
  });

export type Timeline = z.infer<typeof TimelineSchema>;

export function parseTimeline(data: unknown): Timeline {
  return TimelineSchema.parse(data);
}

export function safeParseTimeline(data: unknown) {
  return TimelineSchema.safeParse(data);
}
