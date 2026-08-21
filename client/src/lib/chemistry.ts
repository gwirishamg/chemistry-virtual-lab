import { TitrationConfig } from '../types';

// Mirrors server/src/services/chemistry.service.ts so the flask colour updates
// instantly as the student adds titrant, without a network call per drop.
export function currentPH(trueConcentration: number, volumeAddedMl: number, config: TitrationConfig): number {
  const Ca = trueConcentration;
  const Va = config.analyteVolumeMl;
  const Cb = config.titrantConcentration;
  const Vb = volumeAddedMl;

  const molesAcid = (Ca * Va) / 1000;
  const molesBase = (Cb * Vb) / 1000;
  const totalVolL = (Va + Vb) / 1000;
  const diff = molesAcid - molesBase;

  if (Math.abs(diff) < 1e-8) return 7.0;
  if (diff > 0) return -Math.log10(diff / totalVolL);
  const OH = -diff / totalVolL;
  return 14 - -Math.log10(OH);
}

function hexToRgb(hex: string) {
  const h = hex.replace('#', '');
  return { r: parseInt(h.substring(0, 2), 16), g: parseInt(h.substring(2, 4), 16), b: parseInt(h.substring(4, 6), 16) };
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function lerpColor(hex1: string, hex2: string, t: number) {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  return `rgb(${Math.round(lerp(c1.r, c2.r, t))},${Math.round(lerp(c1.g, c2.g, t))},${Math.round(lerp(c1.b, c2.b, t))})`;
}

export interface FlaskColor {
  hex: string;
  label: string;
  overshoot: boolean;
  near: boolean;
}

export function flaskColor(hasIndicator: boolean, pH: number, config: TitrationConfig): FlaskColor {
  if (!hasIndicator) return { hex: '#eaf3ee', label: 'colourless', overshoot: false, near: false };
  if (pH < config.endpointPhLow) return { hex: '#eaf3ee', label: 'colourless', overshoot: false, near: pH > 6.5 };
  if (pH < config.endpointPhHigh) {
    const t = (pH - config.endpointPhLow) / (config.endpointPhHigh - config.endpointPhLow);
    return { hex: lerpColor('#eaf3ee', '#ef7fb0', t), label: 'pale pink', overshoot: false, near: true };
  }
  if (pH < config.overshootPh) return { hex: '#ec5f9c', label: 'persistent pink', overshoot: false, near: true };
  return { hex: '#a02f6c', label: 'deep magenta — overshot', overshoot: true, near: true };
}

export function concentrationFromTitre(avgTitreMl: number, config: TitrationConfig): number {
  return (config.titrantConcentration * avgTitreMl) / config.analyteVolumeMl;
}
