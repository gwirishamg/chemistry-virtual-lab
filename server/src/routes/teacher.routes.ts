import { Router } from 'express';
import { listStudents, listAttempts } from '../controllers/teacher.controller';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();
router.use(requireAuth, requireRole('TEACHER', 'ADMIN'));
router.get('/students', listStudents);
router.get('/attempts', listAttempts);

export default router;
