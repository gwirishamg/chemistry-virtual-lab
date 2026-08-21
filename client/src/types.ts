export interface User {
  id: number;
  name: string;
  email: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
}

export interface Experiment {
  id: number;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  durationMin: number;
  objective?: string;
  theory?: string;
  safetyNotes?: string;
  apparatus: string[];
  chemicals: string[];
  config?: TitrationConfig;
}

export interface TitrationConfig {
  titrantConcentration: number;
  analyteVolumeMl: number;
  trueValueRange: [number, number];
  endpointPhLow: number;
  endpointPhHigh: number;
  overshootPh: number;
}

export interface Trial {
  index: number;
  initialReading: number;
  finalReading: number;
  titre: number;
  hadIndicator: boolean;
  overshot: boolean;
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
}
