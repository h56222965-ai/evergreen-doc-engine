import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { FunnelShortProps } from './types';
import { ThemeProvider } from './core/ThemeProvider';
import { OpticalPolish } from './core/OpticalPolish';
import { SceneRenderer } from './SceneRenderer';
import { KineticCaptions } from './KineticCaptions';
import { clampTransitionFrames } from './core/motionSpecs';

const resolveAudio = (file: string): string =>
  /^https?:\/\//i.test(file) ? file : staticFile(file.replace(/^\/+/, ''));

/**
 * 9:16 Vertical Funnel Short composition designed to hook viewers in < 2s
 * and drive traffic directly to the Long-Form Documentary via Related Video CTA.
 */
export const ShortsComposition: React.FC<FunnelShortProps> = ({ manifest, shortClip }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const clipStart = shortClip.startSec;
  const clipEnd = clipStart + shortClip.durationSec;

  const overlappingScenes = manifest.scenes
    .filter((s) => s.startSec + s.durationSec > clipStart && s.startSec < clipEnd)
    .map((s) => {
      const localStart = Math.max(0, s.startSec - clipStart);
      const localEnd = Math.min(shortClip.durationSec, s.startSec + s.durationSec - clipStart);
      return { scene: s, localStart, localDuration: Math.max(0.5, localEnd - localStart) };
    });

  const ctaPulse = 0.92 + 0.08 * Math.sin((frame / fps) * 4.5);
  const progressPct = interpolate(
    frame,
    [0, Math.max(1, shortClip.durationSec * fps)],
    [0, 100],
    { extrapolateRight: 'clamp' }
  );

  return (
    <ThemeProvider themeId={shortClip.theme ?? manifest.theme}>
      <AbsoluteFill>
        {/* Clipped voiceover audio from main documentary */}
        {manifest.voiceoverFile && (
          <Audio
            src={resolveAudio(manifest.voiceoverFile)}
            startFrom={Math.round(clipStart * fps)}
            endAt={Math.round(clipEnd * fps)}
            volume={1.0}
          />
        )}

        {/* Reframed 9:16 Documentary Scenes with 12-18 frame transition overlap */}
        {overlappingScenes.map(({ scene, localStart, localDuration }, idx) => {
          const isLast = idx === overlappingScenes.length - 1;
          const overlap = isLast ? 0 : clampTransitionFrames(scene.transitionFrames);
          const from = Math.round(localStart * fps);
          const dur = Math.max(15, Math.round(localDuration * fps) + overlap);
          return (
            <Sequence key={`${scene.id}-short-${idx}`} from={from} durationInFrames={dur}>
              <SceneRenderer
                scene={scene}
                sceneIndex={idx}
                durationInFrames={dur}
                enableSfx={true}
                overlapOut={!isLast}
              />
            </Sequence>
          );
        })}

        {/* High-Retention Top Hook Banner */}
        <div
          style={{
            position: 'absolute',
            top: 96,
            left: 44,
            right: 44,
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '12px 26px',
              backgroundColor: 'rgba(10, 10, 14, 0.86)',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              borderLeft: '8px solid #e11d48',
              borderRadius: 10,
              fontFamily: '"Impact", "Oswald", sans-serif',
              fontSize: 40,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: '#ffffff',
              boxShadow: '0 16px 40px rgba(0,0,0,0.72)',
            }}
          >
            {shortClip.hookText}
          </div>
        </div>

        {/* Bold Vertical Word-Synced Captions */}
        <KineticCaptions words={manifest.words ?? []} offsetSec={clipStart} maxWordsPerLine={4} />

        {/* Persistent Funnel CTA pointing to Related Long-Form Video */}
        <div
          style={{
            position: 'absolute',
            bottom: 92,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              padding: '14px 32px',
              borderRadius: 999,
              background: 'linear-gradient(90deg, #e11d48 0%, #f59e0b 100%)',
              color: '#09090b',
              fontFamily: '"JetBrains Mono", "Consolas", monospace',
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              transform: `scale(${ctaPulse})`,
              boxShadow: '0 12px 34px rgba(225,29,72,0.55)',
            }}
          >
            ▼ {shortClip.ctaText}
          </div>
        </div>

        {/* Top Retention Progress Bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 8,
            backgroundColor: 'rgba(255,255,255,0.14)',
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              backgroundColor: '#e11d48',
            }}
          />
        </div>

        <OpticalPolish letterbox={false} grainOpacity={0.075} paperOpacity={0.03} />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
