import { z } from 'zod';

export const ThemeIdSchema = z.enum([
  'crimson_empire',
  'wework_gold',
  'openai_obsidian',
  'youtube_broadcast',
  'dossier_sepia',
]);
export type ThemeId = z.infer<typeof ThemeIdSchema>;

export const TriggerTypeSchema = z.enum([
  'ink_splash_reveal',
  'glass_pass_through',
  'document_spotlight',
  'counter_roll',
  'bar_chart_race',
  'red_strike_stamp',
  'waveform_quote',
  'filmstrip_slide',
  'silhouette_fallback',
]);
export type TriggerType = z.infer<typeof TriggerTypeSchema>;

export const WordTimestampSchema = z.object({
  word: z.string(),
  start: z.number().nonnegative(),
  end: z.number().nonnegative(),
});
export type WordTimestamp = z.infer<typeof WordTimestampSchema>;

export const CameraMoveSchema = z.object({
  startX: z.number().optional(),
  endX: z.number().optional(),
  startY: z.number().optional(),
  endY: z.number().optional(),
  startZoom: z.number().optional(),
  endZoom: z.number().optional(),
  startRotate: z.number().optional(),
  endRotate: z.number().optional(),
  driftIntensity: z.number().optional(),
  perspective: z.number().optional(),
});
export type CameraMove = z.infer<typeof CameraMoveSchema>;

export const SfxCueSchema = z.object({
  id: z.string(),
  query: z.string(),
  file: z.string().optional(),
  offsetSec: z.number().default(0),
  volume: z.number().min(0).max(1).default(0.45),
});
export type SfxCue = z.infer<typeof SfxCueSchema>;

export const TransitionTypeSchema = z.enum([
  'glass_pass_through',
  'zoom_through',
  'paper_tear',
  'ink_splash',
  'whip_pan',
  'match_cut',
]);
export type SceneTransitionType = z.infer<typeof TransitionTypeSchema>;

export const SceneSchema = z.object({
  id: z.string(),
  startSec: z.number().nonnegative(),
  durationSec: z.number().positive(),
  act: z.string().optional(),
  headline: z.string().optional(),
  subheadline: z.string().optional(),
  narration: z.string().optional(),
  trigger: TriggerTypeSchema,
  transition: TransitionTypeSchema.optional(),
  transitionFrames: z.number().int().min(12).max(18).optional(),
  accentColor: z.string().optional(),
  backgroundImage: z.string().optional(),
  midgroundLabel: z.string().optional(),
  camera: CameraMoveSchema.optional(),
  dofFocus: z.enum(['bg', 'mid', 'fg']).optional(),
  payload: z.record(z.any()).optional(),
  sfx: z.array(SfxCueSchema).optional(),
});
export type Scene = z.infer<typeof SceneSchema>;

export const EpisodeManifestSchema = z.object({
  episodeId: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  theme: ThemeIdSchema.default('crimson_empire'),
  fps: z.number().int().positive().default(30),
  width: z.number().int().positive().default(1920),
  height: z.number().int().positive().default(1080),
  durationSec: z.number().positive(),
  voiceoverFile: z.string().optional(),
  musicBedFile: z.string().optional(),
  words: z.array(WordTimestampSchema).optional(),
  scenes: z.array(SceneSchema).min(1),
  ctaLabel: z.string().optional(),
  aspectMode: z.enum(['16:9', '9:16']).optional(),
});
export type EpisodeManifest = z.infer<typeof EpisodeManifestSchema>;

export const ShortClipSchema = z.object({
  shortId: z.string(),
  title: z.string(),
  hookText: z.string(),
  startSec: z.number().nonnegative(),
  durationSec: z.number().positive().max(60),
  ctaText: z.string().default('TAP RELATED VIDEO FOR FULL STORY'),
  theme: ThemeIdSchema.optional(),
});
export type ShortClip = z.infer<typeof ShortClipSchema>;

export interface DocumentaryProps {
  manifest: EpisodeManifest;
}

export interface FunnelShortProps {
  manifest: EpisodeManifest;
  shortClip: ShortClip;
}
