import React, { createContext, useContext, useMemo } from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CameraMove } from '../types';
import { MOTION_SPECS } from './motionSpecs';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  rotateDeg: number;
  tiltXDeg: number;
  tiltYDeg: number;
  perspective: number;
  progress: number;
}

const DEFAULT_CAMERA_STATE: CameraState = {
  x: 0,
  y: 0,
  zoom: 1,
  rotateDeg: 0,
  tiltXDeg: 0,
  tiltYDeg: 0,
  perspective: 1400,
  progress: 0,
};

const CameraContext = createContext<CameraState>(DEFAULT_CAMERA_STATE);

export const useCameraState = (): CameraState => useContext(CameraContext);

export interface CameraRigProps {
  move?: Partial<CameraMove>;
  durationInFrames: number;
  seed?: number;
  children: React.ReactNode;
}

/**
 * Overlapping Null-Camera Rig.
 * Combines eased macro dolly/pan keyframes (cubic-bezier(0.22, 1, 0.36, 1))
 * with frame-locked multi-frequency sinusoidal drift so there are ZERO frozen frames.
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  move,
  durationInFrames,
  seed = 1,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const camera = useMemo<CameraState>(() => {
    const startX = move?.startX ?? 0;
    const endX = move?.endX ?? -18;
    const startY = move?.startY ?? 0;
    const endY = move?.endY ?? -8;
    const startZoom = move?.startZoom ?? 1.0;
    const endZoom = move?.endZoom ?? 1.1;
    const startRotate = move?.startRotate ?? -0.25;
    const endRotate = move?.endRotate ?? 0.3;
    const drift = move?.driftIntensity ?? 1.0;
    const perspective = move?.perspective ?? 1400;

    const safeDur = Math.max(durationInFrames, 1);
    const progress = interpolate(frame, [0, safeDur], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: MOTION_SPECS.easing,
    });

    const t = frame / fps;
    const s = seed * 1.73;

    // Continuous overlapping sinusoidal micro-drift (guaranteed motion every frame)
    const driftX = (Math.sin(t * 0.63 + s) * 9 + Math.sin(t * 1.41 + s * 2.1) * 3.2) * drift;
    const driftY = (Math.cos(t * 0.51 + s * 1.3) * 6.5 + Math.sin(t * 1.17 + s * 0.7) * 2.4) * drift;
    const driftZoom = Math.sin(t * 0.39 + s * 0.9) * 0.012 * drift;
    const driftRotate = Math.sin(t * 0.44 + s * 1.5) * 0.28 * drift;

    // Subtle wide-angle tilt response proportional to pan offset
    const macroX = interpolate(progress, [0, 1], [startX, endX]);
    const macroY = interpolate(progress, [0, 1], [startY, endY]);
    const macroZoom = interpolate(progress, [0, 1], [startZoom, endZoom]);
    const macroRotate = interpolate(progress, [0, 1], [startRotate, endRotate]);

    const x = macroX + driftX;
    const y = macroY + driftY;
    const zoom = Math.max(0.85, macroZoom + driftZoom);
    const rotateDeg = macroRotate + driftRotate;

    const tiltYDeg = interpolate(x, [-80, 80], [2.4, -2.4], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const tiltXDeg = interpolate(y, [-60, 60], [-1.8, 1.8], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    return { x, y, zoom, rotateDeg, tiltXDeg, tiltYDeg, perspective, progress };
  }, [frame, fps, durationInFrames, move, seed]);

  return (
    <CameraContext.Provider value={camera}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          perspective: `${camera.perspective}px`,
          transformStyle: 'preserve-3d',
        }}
      >
        {children}
      </div>
    </CameraContext.Provider>
  );
};
