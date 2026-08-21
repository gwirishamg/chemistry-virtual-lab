/**
 * Reaction model for the acid-base titration experiment.
 * Strong acid (unknown HCl, fixed volume) titrated with strong base (known NaOH).
 * This is deliberately isolated from the rest of the app so a second experiment
 * (e.g. redox titration) can live in its own service file without touching this one.
 */

export interface TitrationConfig {
  titrantConcentration: number; // mol/dm3, known (NaOH)
  analyteVolumeMl: number; // fixed pipette volume
  endpointPhLow: number;
  endpointPhHigh: number;
  overshootPh: number;
}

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
  if (diff > 0) {
    const H = diff / totalVolL;
    return -Math.log10(H);
  }
  const OH = -diff / totalVolL;
  return 14 - -Math.log10(OH);
}

export function concentrationFromTitre(avgTitreMl: number, config: TitrationConfig): number {
  return (config.titrantConcentration * avgTitreMl) / config.analyteVolumeMl;
}

export function randomTrueValue([min, max]: [number, number]): number {
  return +(min + Math.random() * (max - min)).toFixed(4);
}
