import { TitrationConfig, concentrationFromTitre } from './chemistry.service';

interface TrialInput {
  index: number;
  initialReading: number;
  finalReading: number;
  titre: number;
  hadIndicator: boolean;
  overshot: boolean;
}

interface ActionInput {
  type: string;
}

interface ObservationInput {
  initialObs: string;
  colorChange: string;
  conclusion: string;
  studentConcentration: number | null;
}

export interface ScoreResult {
  total: number;
  procedure: number;
  accuracy: number;
  safety: number;
  observations: number;
  calculations: number;
  finalResult: number;
  mistakes: string[];
  safetyViolations: number;
  avgTitre: number;
  calculatedConcentration: number;
}

export function computeScore(params: {
  trueValue: number;
  config: TitrationConfig;
  trials: TrialInput[];
  actions: ActionInput[];
  observation: ObservationInput | null;
  goggles: boolean;
}): ScoreResult {
  const { trueValue, config, trials, actions, observation, goggles } = params;
  const mistakes: string[] = [];
  let safetyViolations = 0;

  if (!goggles) {
    safetyViolations += 1;
    mistakes.push('Entered the laboratory without safety goggles.');
  }

  const rinsed = actions.some((a) => a.type === 'rinse_burette');
  const usedPipette = actions.some((a) => a.type === 'pipette_analyte');

  trials.forEach((t) => {
    if (!t.hadIndicator) mistakes.push(`Trial ${t.index}: recorded a reading with no indicator in the flask.`);
    if (t.overshot) mistakes.push(`Trial ${t.index}: overshot the endpoint.`);
  });

  // Procedure — 30%
  let procPts = 0;
  const procMax = 6;
  if (rinsed) procPts++;
  if (usedPipette) procPts++;
  if (trials.length >= 1) procPts++;
  if (trials.length >= 2) procPts++;
  if (observation && observation.conclusion.trim().length > 0) procPts++;
  if (observation && observation.colorChange.trim().length > 0) procPts++;
  const procedureScore = Math.min(1, procPts / procMax);

  // Accuracy — 25%
  const avgTitre = trials.length ? trials.reduce((s, t) => s + t.titre, 0) / trials.length : 0;
  const calculatedConcentration = avgTitre > 0 ? concentrationFromTitre(avgTitre, config) : 0;
  let accuracyScore = 0;
  if (calculatedConcentration > 0) {
    const relErr = Math.abs(calculatedConcentration - trueValue) / trueValue;
    accuracyScore = Math.max(0, 1 - relErr * 4);
  }
  const overshootCount = trials.filter((t) => t.overshot).length;
  accuracyScore = Math.max(0, accuracyScore - overshootCount * 0.1);

  // Safety — 15%
  let safetyScore = 1 - safetyViolations * 0.4;
  safetyScore = Math.max(0, safetyScore);

  // Observations — 10%
  let obsFilled = 0;
  if (observation && observation.initialObs.trim().length > 3) obsFilled++;
  if (observation && observation.colorChange.trim().length > 3) obsFilled++;
  const observationsScore = obsFilled / 2;

  // Calculations — 10%
  let calculationsScore = 0;
  if (observation && observation.studentConcentration && calculatedConcentration > 0) {
    const relErr = Math.abs(observation.studentConcentration - calculatedConcentration) / calculatedConcentration;
    calculationsScore = Math.max(0, 1 - relErr * 10);
  }

  // Final result — 10%
  let finalResultScore = 0;
  if (calculatedConcentration > 0) {
    const relErr = Math.abs(calculatedConcentration - trueValue) / trueValue;
    finalResultScore = relErr <= 0.05 ? 1 : Math.max(0, 1 - relErr * 3);
  }

  const genericPenalty = Math.min(15, mistakes.length * 2);

  const weighted =
    procedureScore * 30 +
    accuracyScore * 25 +
    safetyScore * 15 +
    observationsScore * 10 +
    calculationsScore * 10 +
    finalResultScore * 10;

  const total = Math.max(0, Math.min(100, Math.round(weighted - genericPenalty * 0.2)));

  return {
    total,
    procedure: procedureScore,
    accuracy: accuracyScore,
    safety: safetyScore,
    observations: observationsScore,
    calculations: calculationsScore,
    finalResult: finalResultScore,
    mistakes,
    safetyViolations,
    avgTitre,
    calculatedConcentration,
  };
}
