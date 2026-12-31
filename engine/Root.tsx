import React from 'react';
import { Composition } from 'remotion';
import { DocumentaryComposition } from './DocumentaryComposition';
import { ShortsComposition } from './ShortsComposition';
import type { EpisodeManifest, ShortClip } from './types';

export const DEFAULT_DEMO_MANIFEST: EpisodeManifest = {
  episodeId: 'demo-wework-47b',
  title: 'The $47 Billion Illusion',
  subtitle: 'How hype outran basic math',
  theme: 'wework_gold',
  fps: 30,
  width: 1920,
  height: 1080,
  durationSec: 45,
  ctaLabel: 'WATCH THE FULL DOCUMENTARY',
  aspectMode: '16:9',
  words: [
    { word: 'In', start: 0.2, end: 0.45 },
    { word: '2019,', start: 0.46, end: 1.05 },
    { word: 'a', start: 1.06, end: 1.2 },
    { word: 'real', start: 1.21, end: 1.55 },
    { word: 'estate', start: 1.56, end: 1.98 },
    { word: 'company', start: 1.99, end: 2.5 },
    { word: 'convinced', start: 2.52, end: 3.15 },
    { word: 'Wall', start: 3.16, end: 3.5 },
    { word: 'Street', start: 3.51, end: 3.95 },
    { word: 'it', start: 3.96, end: 4.18 },
    { word: 'was', start: 4.2, end: 4.45 },
    { word: 'worth', start: 4.46, end: 4.95 },
    { word: 'forty-seven', start: 4.96, end: 5.75 },
    { word: 'billion', start: 5.76, end: 6.3 },
    { word: 'dollars.', start: 6.31, end: 7.0 },
  ],
  scenes: [
    {
      id: 'scene-01',
      startSec: 0,
      durationSec: 5,
      act: 'ACT I // THE ILLUSION',
      headline: 'THE $47 BILLION CULT',
      subheadline: 'When charisma replaced accounting on Wall Street.',
      trigger: 'ink_splash_reveal',
      midgroundLabel: 'WEWORK',
      dofFocus: 'fg',
      camera: { startZoom: 1.0, endZoom: 1.12, startX: 0, endX: -16 },
      payload: {
        kicker: 'CASE FILE 001',
        headline: 'THE $47 BILLION ILLUSION',
        subheadline: 'How a shared-office landlord fooled the smartest money on Earth.',
      },
      sfx: [],
    },
    {
      id: 'scene-02',
      startSec: 5,
      durationSec: 5,
      act: 'ACT I // THE ILLUSION',
      headline: '47 BILLION TO ZERO',
      subheadline: 'From peak private valuation to public market reckoning.',
      trigger: 'counter_roll',
      midgroundLabel: 'VALUATION',
      dofFocus: 'fg',
      camera: { startZoom: 1.02, endZoom: 1.14, startX: 12, endX: -12 },
      payload: {
        label: 'PRIVATE VALUATION // 2019',
        prefix: '$',
        fromValue: 0,
        toValue: 47000000000,
        crashToValue: 8000000000,
        crashAtProgress: 0.62,
        deltaLabel: '+940% IN 4 YEARS',
        caption: 'Within six weeks of the S-1 filing, $39 billion vanished.',
      },
      sfx: [],
    },
    {
      id: 'scene-03',
      startSec: 10,
      durationSec: 5,
      act: 'ACT II // THE FILING',
      headline: 'WeWork S-1 Reveals $1.9B Loss in One Year',
      subheadline: 'Community-adjusted EBITDA shocked institutional analysts.',
      trigger: 'document_spotlight',
      midgroundLabel: 'EXHIBIT A',
      dofFocus: 'fg',
      camera: { startZoom: 1.0, endZoom: 1.09, startY: 10, endY: -10 },
      payload: {
        docType: 'filing',
        source: 'SEC FORM S-1',
        date: 'AUGUST 14, 2019',
        headline: '“We have a history of losses and expect losses to continue”',
        excerpt:
          'Total net loss reached $1.9 billion on $1.8 billion in revenue, while the company committed to $47.2 billion in future lease obligations.',
        highlightPhrase: '$1.9 billion on $1.8 billion in revenue',
        category: 'S-1 RISK FACTORS // PAGE 22',
      },
      sfx: [],
    },
    {
      id: 'scene-04',
      startSec: 15,
      durationSec: 5,
      act: 'ACT II // THE FILING',
      headline: 'INSIDE THE GLASS OFFICE',
      subheadline: 'A landlord dressed up as a software unicorn.',
      trigger: 'glass_pass_through',
      midgroundLabel: 'UNICORN',
      dofFocus: 'fg',
      camera: { startZoom: 1.0, endZoom: 1.15 },
      payload: {
        badgeText: 'AUGUST 2019',
        title: 'TECH OR REAL ESTATE?',
        detailText: 'Wall Street finally looked past the buzzwords and read the balance sheet.',
      },
      sfx: [],
    },
    {
      id: 'scene-05',
      startSec: 20,
      durationSec: 5,
      act: 'ACT III // THE COMPARISON',
      headline: 'TIME TO $100B HYPE CURVE',
      subheadline: 'How fast modern narratives outpace fundamentals.',
      trigger: 'bar_chart_race',
      midgroundLabel: 'GROWTH',
      dofFocus: 'fg',
      camera: { startZoom: 1.0, endZoom: 1.08, startX: -14, endX: 10 },
      payload: {
        unit: 'MONTHS TO 100 MILLION USERS',
        title: 'SPEED OF VIRAL ADOPTION',
        items: [
          { label: 'ChatGPT', value: 2, displayValue: '2 Months', subtitle: 'RECORD' },
          { label: 'TikTok', value: 9, displayValue: '9 Months' },
          { label: 'Instagram', value: 30, displayValue: '2.5 Years' },
          { label: 'Facebook', value: 54, displayValue: '4.5 Years' },
        ],
        footnote: 'SOURCE: PUBLIC GROWTH BENCHMARKS (ILLUSTRATIVE)',
      },
      sfx: [],
    },
    {
      id: 'scene-06',
      startSec: 25,
      durationSec: 5,
      act: 'ACT III // THE QUOTE',
      headline: 'THE FOUNDER PITCH',
      trigger: 'waveform_quote',
      midgroundLabel: 'QUOTE',
      dofFocus: 'fg',
      camera: { startZoom: 1.02, endZoom: 1.1 },
      payload: {
        speaker: 'FOUNDER ARCHIVE',
        role: 'INVESTOR ROADSHOW',
        year: '2019',
        quote: 'We are not just renting desks. We are changing the way humanity works together.',
      },
      sfx: [],
    },
    {
      id: 'scene-07',
      startSec: 30,
      durationSec: 5,
      act: 'ACT IV // TIMELINE',
      headline: 'RISE AND FALL',
      trigger: 'filmstrip_slide',
      midgroundLabel: '2010–2023',
      dofFocus: 'fg',
      camera: { startZoom: 1.0, endZoom: 1.06 },
      payload: {
        title: 'FROM SOHO TO CHAPTER 11',
        events: [
          { year: '2010', label: 'First Loft', detail: 'One floor in Manhattan' },
          { year: '2017', label: '$20B Round', detail: 'Venture fuel pours in' },
          { year: '2019', label: 'IPO Pulled', detail: 'S-1 exposes massive burn' },
          { year: '2023', label: 'Bankruptcy', detail: 'Chapter 11 restructuring' },
        ],
      },
      sfx: [],
    },
    {
      id: 'scene-08',
      startSec: 35,
      durationSec: 5,
      act: 'ACT IV // INSIDERS',
      headline: 'WHO SIGNED OFF?',
      subheadline: 'Boardrooms cheered until the public markets said no.',
      trigger: 'silhouette_fallback',
      midgroundLabel: 'INSIDERS',
      dofFocus: 'fg',
      camera: { startZoom: 1.0, endZoom: 1.12 },
      payload: {
        alias: 'ANONYMOUS ADVISOR',
        name: 'THE ENABLERS',
        tagline: 'Every bubble requires both a dreamer and a banker who refuses to blink.',
      },
      sfx: [],
    },
    {
      id: 'scene-09',
      startSec: 40,
      durationSec: 5,
      act: 'ACT V // VERDICT',
      headline: 'WEWORK IPO',
      subheadline: 'November 2023 — Chapter 11 Filing',
      trigger: 'red_strike_stamp',
      midgroundLabel: 'VERDICT',
      dofFocus: 'fg',
      camera: { startZoom: 1.0, endZoom: 1.08 },
      payload: {
        subjectTitle: 'THE $47B DREAM',
        subjectSubtitle: 'Once the highest-valued startup in America.',
        stampText: 'BANKRUPT',
        showRedX: true,
        stampDelayFrames: 24,
      },
      sfx: [],
    },
  ],
};

export const DEFAULT_DEMO_SHORT: ShortClip = {
  shortId: 'short-01',
  title: 'How $39 Billion Vanished in 6 Weeks',
  hookText: 'HOW $39 BILLION VANISHED',
  startSec: 5,
  durationSec: 15,
  ctaText: 'TAP RELATED VIDEO FOR FULL DOC',
  theme: 'wework_gold',
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Documentary"
        component={DocumentaryComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={DEFAULT_DEMO_MANIFEST.durationSec * DEFAULT_DEMO_MANIFEST.fps}
        fps={DEFAULT_DEMO_MANIFEST.fps}
        width={1920}
        height={1080}
        defaultProps={{ manifest: DEFAULT_DEMO_MANIFEST }}
        calculateMetadata={({ props }) => {
          const m = (props.manifest as EpisodeManifest | undefined) ?? DEFAULT_DEMO_MANIFEST;
          const fps = m.fps || 30;
          return {
            durationInFrames: Math.max(30, Math.round(m.durationSec * fps)),
            fps,
            width: m.width || 1920,
            height: m.height || 1080,
          };
        }}
      />
      <Composition
        id="FunnelShort"
        component={ShortsComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={DEFAULT_DEMO_SHORT.durationSec * DEFAULT_DEMO_MANIFEST.fps}
        fps={DEFAULT_DEMO_MANIFEST.fps}
        width={1080}
        height={1920}
        defaultProps={{ manifest: DEFAULT_DEMO_MANIFEST, shortClip: DEFAULT_DEMO_SHORT }}
        calculateMetadata={({ props }) => {
          const m = (props.manifest as EpisodeManifest | undefined) ?? DEFAULT_DEMO_MANIFEST;
          const s = (props.shortClip as ShortClip | undefined) ?? DEFAULT_DEMO_SHORT;
          const fps = m.fps || 30;
          return {
            durationInFrames: Math.max(30, Math.round(s.durationSec * fps)),
            fps,
            width: 1080,
            height: 1920,
          };
        }}
      />
    </>
  );
};
