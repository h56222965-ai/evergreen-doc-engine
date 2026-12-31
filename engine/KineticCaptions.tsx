import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import type { WordTimestamp } from './types';
import { useTheme } from './core/ThemeProvider';

export interface KineticCaptionsProps {
  words: WordTimestamp[];
  offsetSec?: number;
  maxWordsPerLine?: number;
}

/**
 * Word-level synchronized documentary captions with active-word accent highlight.
 */
export const KineticCaptions: React.FC<KineticCaptionsProps> = ({
  words,
  offsetSec = 0,
  maxWordsPerLine = 6,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isVertical = height > width;
  const nowSec = frame / fps + offsetSec;

  if (!words || words.length === 0) {
    return null;
  }

  // Find active word index
  let activeIdx = -1;
  for (let i = 0; i < words.length; i++) {
    if (nowSec >= words[i].start && nowSec <= words[i].end + 0.18) {
      activeIdx = i;
      break;
    }
  }
  if (activeIdx === -1) {
    return null;
  }

  const chunkStart = Math.floor(activeIdx / maxWordsPerLine) * maxWordsPerLine;
  const chunk = words.slice(chunkStart, chunkStart + maxWordsPerLine);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: isVertical ? 230 : 78,
        paddingLeft: isVertical ? 54 : 160,
        paddingRight: isVertical ? 54 : 160,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: isVertical ? '8px 14px' : '6px 12px',
          padding: isVertical ? '16px 26px' : '12px 24px',
          borderRadius: 12,
          backgroundColor: 'rgba(4, 5, 8, 0.72)',
          backdropFilter: 'blur(6px)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 14px 36px rgba(0,0,0,0.65)',
        }}
      >
        {chunk.map((item, localIdx) => {
          const globalIdx = chunkStart + localIdx;
          const isActive = globalIdx === activeIdx;
          return (
            <span
              key={`${item.word}-${globalIdx}`}
              style={{
                fontFamily: isVertical ? theme.fontDisplay : theme.fontSans,
                fontWeight: isVertical ? 800 : 700,
                fontSize: isVertical ? 48 : 34,
                letterSpacing: isVertical ? '0.03em' : '0.01em',
                textTransform: isVertical ? 'uppercase' : 'none',
                color: isActive ? theme.accentSecondary : theme.textPrimary,
                textShadow: isActive ? `0 0 18px ${theme.glowSecondary}` : '0 2px 10px rgba(0,0,0,0.9)',
                transform: isActive ? 'scale(1.06)' : 'scale(1)',
                transition: 'none',
              }}
            >
              {item.word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
