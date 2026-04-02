import { Router } from 'express';
import { createComment, getComments, getAllComments, moderateComment, deleteComment } from '../controllers/comments.controller.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', getComments);                                    // públicos (aprobados)
router.post('/', authenticateToken, createComment);              // cliente autenticado
router.get('/admin/all', requireAdmin, getAllComments);           // admin
router.patch('/:id', requireAdmin, moderateComment);             // admin
router.delete('/:id', requireAdmin, deleteComment);              // admin

export default router;
