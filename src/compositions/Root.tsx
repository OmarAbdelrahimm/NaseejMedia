import React from 'react';
import { Composition } from 'remotion';
import { TimelineSchema } from '../lib/timeline-schema';
import { defaultTimeline } from '../lib/default-timeline';
import { EpisodeVisual } from './EpisodeVisual';
import { EditorialProof, PROOF_TIMELINE } from './EditorialProof';
import { Thumbnail } from './Thumbnail';

/**
 * Composition registry. Duration/fps/dimensions are derived from the validated
 * timeline passed as input props, so one template serves every episode and format.
 */
export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="NaseejEpisode"
        component={EpisodeVisual}
        schema={TimelineSchema}
        defaultProps={defaultTimeline}
        calculateMetadata={({ props }) => ({
          durationInFrames: props.episode.durationInFrames,
          fps: props.episode.fps,
          width: props.episode.width,
          height: props.episode.height,
        })}
      />
      <Composition
        id="NaseejVertical"
        component={(props) => <EpisodeVisual {...props} vertical />}
        schema={TimelineSchema}
        defaultProps={defaultTimeline}
        calculateMetadata={({ props }) => ({
          durationInFrames: props.episode.durationInFrames,
          fps: props.episode.fps,
          width: 1080,
          height: 1920,
        })}
      />
      <Composition
        id="NaseejProof"
        component={EditorialProof}
        durationInFrames={PROOF_TIMELINE.total}
        fps={PROOF_TIMELINE.fps}
        width={1920}
        height={1080}
      />
      <Composition
        id="NaseejThumb"
        component={Thumbnail}
        durationInFrames={1}
        fps={30}
        width={1280}
        height={720}
        defaultProps={{ variant: 'paper' as const, headline: 'كسر اليقين', kicker: 'الحلقة الأولى' }}
      />
    </>
  );
};
