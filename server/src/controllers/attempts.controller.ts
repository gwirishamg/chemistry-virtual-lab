import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthedRequest } from '../types';
import { computeScore } from '../services/scoring.service';

async function loadOwnedAttempt(attemptId: number, userId: number, role: string) {
  const attempt = await prisma.experimentAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt) return null;
  if (attempt.userId !== userId && role === 'STUDENT') return null;
  return attempt;
}

export async function logAction(req: AuthedRequest, res: Response) {
  const attemptId = Number(req.params.id);
  const attempt = await loadOwnedAttempt(attemptId, req.user!.userId, req.user!.role);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });

  const { type, detail } = req.body as { type: string; detail?: string };
  if (!type) return res.status(400).json({ error: 'type is required' });

  const action = await prisma.labAction.create({
    data: { attemptId, type, detail: detail || '' },
  });
  res.status(201).json(action);
}

export async function logTrial(req: AuthedRequest, res: Response) {
  const attemptId = Number(req.params.id);
  const attempt = await loadOwnedAttempt(attemptId, req.user!.userId, req.user!.role);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });

  const { initialReading, finalReading, hadIndicator, overshot } = req.body as {
    initialReading: number;
    finalReading: number;
    hadIndicator: boolean;
    overshot: boolean;
  };
  if (initialReading == null || finalReading == null) {
    return res.status(400).json({ error: 'initialReading and finalReading are required' });
  }

  const existingCount = await prisma.trial.count({ where: { attemptId } });
  const titre = +(finalReading - initialReading).toFixed(2);

  const trial = await prisma.trial.create({
    data: {
      attemptId,
      index: existingCount + 1,
      initialReading,
      finalReading,
      titre,
      hadIndicator: !!hadIndicator,
      overshot: !!overshot,
    },
  });
  res.status(201).json(trial);
}

export async function saveObservation(req: AuthedRequest, res: Response) {
  const attemptId = Number(req.params.id);
  const attempt = await loadOwnedAttempt(attemptId, req.user!.userId, req.user!.role);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });

  const { initialObs, colorChange, conclusion, studentConcentration } = req.body as {
    initialObs: string;
    colorChange: string;
    conclusion: string;
    studentConcentration: number | null;
  };

  const observation = await prisma.observation.upsert({
    where: { attemptId },
    update: { initialObs, colorChange, conclusion, studentConcentration },
    create: { attemptId, initialObs, colorChange, conclusion, studentConcentration },
  });
  res.json(observation);
}

export async function completeAttempt(req: AuthedRequest, res: Response) {
  const attemptId = Number(req.params.id);
  const attempt = await loadOwnedAttempt(attemptId, req.user!.userId, req.user!.role);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });

  const experiment = await prisma.experiment.findUnique({ where: { id: attempt.experimentId } });
  if (!experiment) return res.status(404).json({ error: 'Experiment not found' });

  const trials = await prisma.trial.findMany({ where: { attemptId }, orderBy: { index: 'asc' } });
  const actions = await prisma.labAction.findMany({ where: { attemptId } });
  const observation = await prisma.observation.findUnique({ where: { attemptId } });

  const goggles = !actions.some((a) => a.type === 'entered_without_goggles');

  const result = computeScore({
    trueValue: attempt.trueValue,
    config: experiment.config as any,
    trials,
    actions,
    observation: observation
      ? {
          initialObs: observation.initialObs,
          colorChange: observation.colorChange,
          conclusion: observation.conclusion,
          studentConcentration: observation.studentConcentration,
        }
      : null,
    goggles,
  });

  const durationSec = Math.round((Date.now() - attempt.startedAt.getTime()) / 1000);

  await prisma.experimentAttempt.update({
    where: { id: attemptId },
    data: { status: 'completed', completedAt: new Date(), durationSec },
  });

  const score = await prisma.score.upsert({
    where: { attemptId },
    update: {
      total: result.total,
      procedure: result.procedure,
      accuracy: result.accuracy,
      safety: result.safety,
      observations: result.observations,
      calculations: result.calculations,
      finalResult: result.finalResult,
      mistakes: result.mistakes,
      safetyViolations: result.safetyViolations,
    },
    create: {
      attemptId,
      total: result.total,
      procedure: result.procedure,
      accuracy: result.accuracy,
      safety: result.safety,
      observations: result.observations,
      calculations: result.calculations,
      finalResult: result.finalResult,
      mistakes: result.mistakes,
      safetyViolations: result.safetyViolations,
    },
  });

  res.json({ score, avgTitre: result.avgTitre, calculatedConcentration: result.calculatedConcentration, durationSec });
}

export async function getAttempt(req: AuthedRequest, res: Response) {
  const attemptId = Number(req.params.id);
  const attempt = await loadOwnedAttempt(attemptId, req.user!.userId, req.user!.role);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });

  const [experiment, trials, actions, observation, score, user] = await Promise.all([
    prisma.experiment.findUnique({ where: { id: attempt.experimentId } }),
    prisma.trial.findMany({ where: { attemptId }, orderBy: { index: 'asc' } }),
    prisma.labAction.findMany({ where: { attemptId }, orderBy: { createdAt: 'asc' } }),
    prisma.observation.findUnique({ where: { attemptId } }),
    prisma.score.findUnique({ where: { attemptId } }),
    prisma.user.findUnique({ where: { id: attempt.userId } }),
  ]);

  res.json({
    attempt,
    experiment,
    trials,
    actions,
    observation,
    score,
    student: user ? { name: user.name, email: user.email } : null,
  });
}
