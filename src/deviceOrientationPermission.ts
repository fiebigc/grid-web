/**
 * iOS 13+ Safari: orientation requires a user gesture; call from a click handler.
 * Non‑iOS: permission is not exposed; treated as "granted".
 */
export type OrientationPermission = 'granted' | 'denied' | 'unsupported';

export async function requestDeviceOrientationIfNeeded(): Promise<OrientationPermission> {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
    return 'unsupported';
  }
  const ext = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> };
  if (typeof ext.requestPermission === 'function') {
    try {
      const r = await ext.requestPermission();
      return r === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  return 'granted';
}
