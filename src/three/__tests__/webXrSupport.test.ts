import { describe, expect, it, vi } from 'vitest';
import type * as THREE from 'three';
import {
  WEBXR_SESSION_OPTIONS,
  configureWebXrRenderer,
  detectWebXrSupport,
  toggleImmersiveVrSession
} from '../webXrSupport';

describe('webXrSupport (Standard WebXR Detection & Desktop Graceful Fallback)', () => {
  it('detects unsupported runtime and falls back cleanly on desktop browsers', async () => {
    const noXr = await detectWebXrSupport({});
    expect(noXr.status).toBe('unsupported');
    expect(noXr.supported).toBe(false);
    expect(noXr.messageZh).toContain('自动降级');

    const refused = await detectWebXrSupport({
      xr: { isSessionSupported: async () => false }
    });
    expect(refused.status).toBe('unsupported');
    expect(refused.supported).toBe(false);
  });

  it('detects supported immersive-vr runtime on XR headsets cleanly', async () => {
    const res = await detectWebXrSupport({
      xr: { isSessionSupported: async (mode) => mode === 'immersive-vr' }
    });
    expect(res.status).toBe('supported');
    expect(res.supported).toBe(true);
    expect(res.messageZh).toContain('immersive-vr');
  });

  it('enables Three.js renderer.xr and manages XRSession start/end lifecycle', async () => {
    const endSpy = vi.fn().mockResolvedValue(undefined);
    const listeners: Record<string, () => void> = {};
    const fakeSession = {
      addEventListener: vi.fn((ev: string, cb: () => void) => {
        listeners[ev] = cb;
      }),
      removeEventListener: vi.fn((ev: string) => {
        delete listeners[ev];
      }),
      end: endSpy
    } as unknown as XRSession;

    const setSessionSpy = vi.fn().mockResolvedValue(undefined);
    const setRefSpaceSpy = vi.fn();
    const fakeRenderer = {
      xr: {
        enabled: false,
        setReferenceSpaceType: setRefSpaceSpy,
        setSession: setSessionSpy
      }
    } as unknown as THREE.WebGLRenderer;

    configureWebXrRenderer(fakeRenderer);
    expect(fakeRenderer.xr.enabled).toBe(true);
    expect(setRefSpaceSpy).toHaveBeenCalledWith('local-floor');

    const startedSpy = vi.fn();
    const endedSpy = vi.fn();
    const session = await toggleImmersiveVrSession({
      renderer: fakeRenderer,
      currentSession: null,
      nav: {
        xr: {
          requestSession: vi.fn().mockResolvedValue(fakeSession)
        }
      },
      onSessionStarted: startedSpy,
      onSessionEnded: endedSpy
    });

    expect(session).toBe(fakeSession);
    expect(setSessionSpy).toHaveBeenCalledWith(fakeSession);
    expect(startedSpy).toHaveBeenCalledWith(fakeSession);
    expect(WEBXR_SESSION_OPTIONS.optionalFeatures).toContain('local-floor');

    listeners.end?.();
    expect(endedSpy).toHaveBeenCalledTimes(1);

    const closed = await toggleImmersiveVrSession({
      renderer: fakeRenderer,
      currentSession: fakeSession
    });
    expect(closed).toBeNull();
    expect(endSpy).toHaveBeenCalledTimes(1);
  });
});
