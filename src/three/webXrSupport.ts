import * as THREE from 'three';

export type WebXrStatus = 'checking' | 'supported' | 'unsupported' | 'active' | 'error';

export interface WebXrCapabilityState {
  status: WebXrStatus;
  supported: boolean;
  messageZh: string;
}

export interface WebXrNavigatorLike {
  xr?: {
    isSessionSupported?: (mode: string) => Promise<boolean>;
    requestSession?: (
      mode: string,
      options?: { optionalFeatures?: string[] }
    ) => Promise<XRSession>;
  };
}

export const WEBXR_SESSION_OPTIONS = {
  optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers']
};

export function configureWebXrRenderer(renderer: THREE.WebGLRenderer): void {
  renderer.xr.enabled = true;
  if (typeof renderer.xr.setReferenceSpaceType === 'function') {
    renderer.xr.setReferenceSpaceType('local-floor');
  }
}

export async function detectWebXrSupport(
  nav: WebXrNavigatorLike | undefined = typeof navigator !== 'undefined'
    ? (navigator as unknown as WebXrNavigatorLike)
    : undefined
): Promise<WebXrCapabilityState> {
  const xrApi = nav?.xr;
  if (!xrApi || typeof xrApi.isSessionSupported !== 'function') {
    return {
      status: 'unsupported',
      supported: false,
      messageZh: '桌面端 WebGL 仿真模式（当前浏览器未启用 WebXR，已自动降级为桌面交互）'
    };
  }

  try {
    const supported = await xrApi.isSessionSupported('immersive-vr');
    if (supported) {
      return {
        status: 'supported',
        supported: true,
        messageZh: 'WebXR immersive-vr 就绪 · 可在 PICO 浏览器进入空间立体视图'
      };
    }
    return {
      status: 'unsupported',
      supported: false,
      messageZh: '桌面端 WebGL 仿真模式（未检测到头显 WebXR 运行时，已自动降级）'
    };
  } catch {
    return {
      status: 'unsupported',
      supported: false,
      messageZh: '桌面端 WebGL 仿真模式（WebXR 环境检测受限，已自动降级）'
    };
  }
}

export async function toggleImmersiveVrSession(params: {
  renderer: THREE.WebGLRenderer;
  currentSession: XRSession | null;
  nav?: WebXrNavigatorLike;
  onSessionStarted?: (session: XRSession) => void;
  onSessionEnded?: () => void;
}): Promise<XRSession | null> {
  const { renderer, currentSession, onSessionStarted, onSessionEnded } = params;
  const nav =
    params.nav ??
    (typeof navigator !== 'undefined' ? (navigator as unknown as WebXrNavigatorLike) : undefined);

  if (currentSession) {
    await currentSession.end();
    return null;
  }

  const xrApi = nav?.xr;
  if (!xrApi || typeof xrApi.requestSession !== 'function') {
    throw new Error('当前浏览器不支持 WebXR immersive-vr 会话');
  }

  configureWebXrRenderer(renderer);
  const session = await xrApi.requestSession('immersive-vr', WEBXR_SESSION_OPTIONS);
  const handleEnded = () => {
    session.removeEventListener('end', handleEnded);
    onSessionEnded?.();
  };
  session.addEventListener('end', handleEnded);
  await renderer.xr.setSession(session);
  onSessionStarted?.(session);
  return session;
}
