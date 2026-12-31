import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useTheme } from '../core/ThemeProvider';

export interface DocumentSpotlightPayload {
  source?: string;
  date?: string;
  category?: string;
  headline?: string;
  excerpt?: string;
  highlightPhrase?: string;
  highlightColor?: string;
  docType?: 'news' | 'filing' | 'tweet';
  handle?: string;
}

/**
 * 3D-tilted archival news article / SEC S-1 filing / tweet card
 * with a glowing animated highlighter mask-reveal sweeping across the key quote.
 */
export const DocumentSpotlight: React.FC<{
  payload: DocumentSpotlightPayload;
  headline: string;
  subheadline?: string;
}> = ({ payload, headline, subheadline }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isVertical = height > width;

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 100, mass: 0.9 },
  });

  const highlightProgress = interpolate(frame, [20, 56], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const tiltY = interpolate(frame, [0, 180], [-8, 6], {
    extrapolateRight: 'clamp',
  });
  const tiltX = interpolate(frame, [0, 180], [6, 2], {
    extrapolateRight: 'clamp',
  });

  const docType = payload.docType ?? 'news';
  const source = payload.source || (docType === 'filing' ? 'SEC FORM S-1 FILING' : 'BBC BUSINESS');
  const date = payload.date || 'ARCHIVED RECORD';
  const docHeadline = payload.headline || headline;
  const excerpt =
    payload.excerpt ||
    subheadline ||
    'The company burned billions in cash while projecting an aura of unstoppable hypergrowth to public investors.';
  const highlightPhrase = payload.highlightPhrase || excerpt;
  const hlColor = payload.highlightColor ?? '#fde047';

  // Split excerpt so the key phrase gets the animated yellow highlighter sweep
  const idx = excerpt.toLowerCase().indexOf(highlightPhrase.toLowerCase());
  const before = idx >= 0 ? excerpt.slice(0, idx) : '';
  const match = idx >= 0 ? excerpt.slice(idx, idx + highlightPhrase.length) : excerpt;
  const after = idx >= 0 ? excerpt.slice(idx + highlightPhrase.length) : '';

  const cardWidth = isVertical ? 900 : 1080;

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 40px' : '0 80px',
      }}
    >
      {/* 3D Tilted Document Sheet */}
      <div
        style={{
          width: cardWidth,
          backgroundColor: theme.paper,
          color: theme.paperInk,
          borderRadius: docType === 'tweet' ? 22 : 6,
          padding: isVertical ? '52px 48px' : '54px 66px',
          transform: `translateY(${(1 - enter) * 90}px) scale(${0.86 + enter * 0.14}) rotateX(${tiltX}deg) rotateY(${tiltY}deg) rotateZ(-1.6deg)`,
          boxShadow: `0 44px 100px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(0,0,0,0.12), inset 0 0 80px rgba(139,109,62,0.11)`,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Spotlight Cone across Paper */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(circle at ${32 + Math.sin(frame / fps * 0.5) * 20}% 35%, rgba(255,255,255,0.45) 0%, transparent 58%)`,
          }}
        />

        {/* Subtle Paper Horizontal Rules for Filing look */}
        {docType === 'filing' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              backgroundImage:
                'repeating-linear-gradient(0deg, transparent, transparent 35px, rgba(0,0,0,0.04) 36px)',
            }}
          />
        )}

        {/* Header Masthead */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `3px solid ${docType === 'news' ? theme.accentPrimary : '#1f1c18'}`,
            paddingBottom: 16,
            marginBottom: 28,
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span
              style={{
                backgroundColor: docType === 'filing' ? '#171512' : theme.accentPrimary,
                color: '#ffffff',
                padding: '6px 14px',
                fontFamily: theme.fontMono,
                fontSize: isVertical ? 20 : 17,
                fontWeight: 800,
                letterSpacing: '0.14em',
              }}
            >
              {source}
            </span>
            {payload.handle && (
              <span
                style={{
                  fontFamily: theme.fontMono,
                  fontSize: 18,
                  color: '#57534e',
                }}
              >
                {payload.handle}
              </span>
            )}
          </div>
          <span
            style={{
              fontFamily: theme.fontMono,
              fontSize: isVertical ? 18 : 16,
              color: '#57534e',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
            }}
          >
            {date}
          </span>
        </div>

        {/* Document Headline */}
        <h3
          style={{
            margin: '0 0 24px 0',
            fontFamily: theme.fontSerif,
            fontWeight: 800,
            fontSize: isVertical ? 48 : 50,
            lineHeight: 1.12,
            color: '#11100e',
            position: 'relative',
          }}
        >
          {docHeadline}
        </h3>

        {/* Highlighted Excerpt */}
        <p
          style={{
            margin: 0,
            fontFamily: docType === 'filing' ? theme.fontMono : theme.fontSerif,
            fontSize: isVertical ? 30 : 28,
            lineHeight: 1.62,
            color: '#292524',
            position: 'relative',
          }}
        >
          {before}
          <span
            style={{
              backgroundImage: `linear-gradient(120deg, ${hlColor} 0%, ${hlColor} 100%)`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: `${highlightProgress}% 88%`,
              backgroundPosition: '0 72%',
              padding: '2px 4px',
              borderRadius: 3,
              fontWeight: 700,
              color: '#0c0a09',
            }}
          >
            {match}
          </span>
          {after}
        </p>

        {/* Bottom Exhibit Stamp */}
        <div
          style={{
            marginTop: 34,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: theme.fontMono,
            fontSize: 14,
            letterSpacing: '0.18em',
            color: '#78716c',
            textTransform: 'uppercase',
          }}
        >
          <span>{payload.category || 'EXHIBIT A // PRIMARY SOURCE'}</span>
          <span>VERIFIED ARCHIVE</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
