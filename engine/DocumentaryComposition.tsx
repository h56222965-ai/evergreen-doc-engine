import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { DocumentaryProps } from './types';
import { ThemeProvider } from './core/ThemeProvider';
import { OpticalPolish } from './core/OpticalPolish';
import { SceneRenderer } from './SceneRenderer';
import { KineticCaptions } from './KineticCaptions';

const resolveAudio = (file: string): string =>
  /^https?:\/\//i.test(file) ? file : staticFile(file.replace(/^\/+/, ''));

export const DocumentaryComposition: React.FC<DocumentaryProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  const currentScene =
    manifest.scenes.find(
      (s) => nowSec >= s.startSec && nowSec < s.startSec + s.durationSec
    ) ?? manifest.scenes[manifest.scenes.length - 1];

  return (
    <ThemeProvider
      themeId={manifest.theme}
      accentOverride={currentScene?.accentColor}
    >
      <AbsoluteFill>
        {/* Audio Beds */}
        {manifest.voiceoverFile && (
          <Audio src={resolveAudio(manifest.voiceoverFile)} volume={1.0} />
        )}
        {manifest.musicBedFile && (
          <Audio src={resolveAudio(manifest.musicBedFile)} volume={0.14} loop />
        )}

        {/* Word-Synced Documentary Scenes */}
        {manifest.scenes.map((scene, idx) => {
          const from = Math.max(0, Math.round(scene.startSec * fps));
          const dur = Math.max(15, Math.round(scene.durationSec * fps));
          return (
            <Sequence key={scene.id} from={from} durationInFrames={dur}>
              <SceneRenderer
                scene={scene}
                sceneIndex={idx}
                durationInFrames={dur}
                enableSfx={true}
              />
            </Sequence>
          );
        })}

        {/* Kinetic Word-Level Captions */}
        <KineticCaptions words={manifest.words ?? []} maxWordsPerLine={7} />

        {/* Final Cinema Optical Polish */}
        <OpticalPolish
          actLabel={currentScene?.act}
          letterbox={true}
          grainOpacity={0.08}
          paperOpacity={0.04}
        />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
