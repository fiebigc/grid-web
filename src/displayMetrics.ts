import { CM_PER_INCH } from './constants';

/** CSS / web reference PPI (matches Flutter kWebReferencePpi). */
const WEB_REF_PPI = 96;

export function logicalPixelsPerCm(calibrationFactor: number): number {
  const dpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
  const ppi = WEB_REF_PPI * calibrationFactor;
  const physicalPerCm = ppi / CM_PER_INCH;
  // 2× so 100% calibration matches physical ruler on typical displays (previously required ~200%)
  return (physicalPerCm / dpr) * 2;
}
