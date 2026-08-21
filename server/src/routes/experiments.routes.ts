import { Router } from 'express';
import { listExperiments, getExperiment, startExperiment } from '../controllers/experiments.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.get('/', requireAuth, listExperiments);
router.get('/:slug', requireAuth, getExperiment);
router.post('/:slug/start', requireAuth, startExperiment);

export default router;
