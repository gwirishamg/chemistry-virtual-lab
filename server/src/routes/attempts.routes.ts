import { Router } from 'express';
import { logAction, logTrial, saveObservation, completeAttempt, getAttempt } from '../controllers/attempts.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.get('/:id', requireAuth, getAttempt);
router.get('/:id/report', requireAuth, getAttempt); // report reuses the same payload; format client-side or extend here
router.post('/:id/action', requireAuth, logAction);
router.post('/:id/trial', requireAuth, logTrial);
router.post('/:id/observation', requireAuth, saveObservation);
router.post('/:id/complete', requireAuth, completeAttempt);

export default router;
