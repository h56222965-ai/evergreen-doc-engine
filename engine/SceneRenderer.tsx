import React from 'react';
import { AbsoluteFill, Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Scene } from './types';
import { CameraRig } from './core/CameraRig';
import { DepthLayerStack } from './core/DepthLayerStack';
import {
  BarChartRace,
  CounterRoll,
  DocumentSpotlight,
  FilmstripSlide,
  GlassPassThrough,
  InkSplashReveal,
  RedStrikeStamp,
  SilhouetteFallback,
  WaveformQuote,
} from './triggers';

const resolveMediaSrc = (src: string): string => {
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ''));
};

export interface SceneRendererProps {
  scene: Scene;
  sceneIndex: number;
  durationInFrames: number;
  enableSfx?: boolean;
}

export const SceneRenderer: React.FC<SceneRendererProps> = ({
  scene,
  sceneIndex,
  durationInFrames,
  enableSfx = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Smooth cross-dissolve entrance & slight exit fade so cuts feel editorial
  const fadeIn = interpolate(frame, [0, 9], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(durationInFrames - 8, 1), durationInFrames],
    [1, 0.25],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );
  const sceneOpacity = Math.min(fadeIn, fadeOut);

  const payload = scene.payload ?? {};
  const headline = scene.headline ?? '';
  const subheadline = scene.subheadline;

  const renderTrigger = () => {
    switch (scene.trigger) {
      case 'ink_splash_reveal':
        return (
          <InkSplashReveal
            payload={payload}
            headline={headline}
            subheadline={subheadline}
          />
        );
      case 'glass_pass_through':
        return (
          <GlassPassThrough
            payload={payload}
            headline={headline}
            subheadline={subheadline}
            durationInFrames={durationInFrames}
          />
        );
      case 'document_spotlight':
        return (
          <DocumentSpotlight
            payload={payload}
            headline={headline}
            subheadline={subheadline}
          />
        );
      case 'counter_roll':
        return (
          <CounterRoll
            payload={payload}
            headline={headline}
            subheadline={subheadline}
            durationInFrames={durationInFrames}
          />
        );
      case 'bar_chart_race':
        return (
          <BarChartRace
            payload={payload}
            headline={headline}
            subheadline={subheadline}
            durationInFrames={durationInFrames}
          />
        );
      case 'red_strike_stamp':
        return (
          <RedStrikeStamp
            payload={payload}
            headline={headline}
            subheadline={subheadline}
          />
        );
      case 'waveform_quote':
        return (
          <WaveformQuote
            payload={payload}
            headline={headline}
            subheadline={subheadline}
          />
        );
      case 'filmstrip_slide':
        return (
          <FilmstripSlide
            payload={payload}
            headline={headline}
            subheadline={subheadline}
            durationInFrames={durationInFrames}
          />
        );
      case 'silhouette_fallback':
      default:
        return (
          <SilhouetteFallback
            payload={payload}
            headline={headline}
            subheadline={subheadline}
          />
        );
    }
  };

  return (
    <AbsoluteFill style={{ opacity: sceneOpacity }}>
      <CameraRig move={scene.camera} durationInFrames={durationInFrames} seed={sceneIndex + 1}>
        <DepthLayerStack
          focus={scene.dofFocus ?? 'fg'}
          seed={sceneIndex + 1}
          background={
            scene.backgroundImage ? (
              <Img
                src={resolveMediaSrc(scene.backgroundImage)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  opacity: 0.28,
                  filter: 'grayscale(70%) contrast(1.2)',
                }}
              />
            ) : undefined
          }
          midground={
            scene.midgroundLabel ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: '"Impact", "Oswald", sans-serif',
                  fontSize: 280,
                  letterSpacing: '0.08em',
                  color: 'rgba(255,255,255,0.035)',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                  userSelect: 'none',
                }}
              >
                {scene.midgroundLabel}
              </div>
            ) : undefined
          }
          foreground={renderTrigger()}
        />
      </CameraRig>

      {/* Word-synced Freesound SFX cues (only played if real downloaded audio files are attached) */}
      {enableSfx &&
        (scene.sfx ?? []).map((cue) => {
          if (!cue.file) return null;
          const fromFrame = Math.max(0, Math.round(cue.offsetSec * fps));
          return (
            <Sequence key={cue.id} from={fromFrame} layout="none">
              <Audio src={resolveMediaSrc(cue.file)} volume={cue.volume} />
            </Sequence>
          );
        })}
    </AbsoluteFill>
  );
};
