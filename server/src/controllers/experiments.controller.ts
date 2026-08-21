import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthedRequest } from '../types';
import { randomTrueValue } from '../services/chemistry.service';

export async function listExperiments(_req: AuthedRequest, res: Response) {
  const experiments = await prisma.experiment.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
      difficulty: true,
      durationMin: true,
      apparatus: true,
      chemicals: true,
    },
    orderBy: { id: 'asc' },
  });
  res.json(experiments);
}

export async function getExperiment(req: AuthedRequest, res: Response) {
  const experiment = await prisma.experiment.findUnique({ where: { slug: req.params.slug } });
  if (!experiment) return res.status(404).json({ error: 'Experiment not found' });
  res.json(experiment);
}

export async function startExperiment(req: AuthedRequest, res: Response) {
  const experiment = await prisma.experiment.findUnique({ where: { slug: req.params.slug } });
  if (!experiment) return res.status(404).json({ error: 'Experiment not found' });

  const config = experiment.config as any;
  const trueValue = randomTrueValue(config.trueValueRange);

  const attempt = await prisma.experimentAttempt.create({
    data: { userId: req.user!.userId, experimentId: experiment.id, trueValue },
  });

  // NOTE: trueValue is returned here so the client can render live colour/pH changes
  // without a network round trip on every drop. See README section on this trade-off.
  res.status(201).json({
    attemptId: attempt.id,
    trueValue,
    config,
  });
}
