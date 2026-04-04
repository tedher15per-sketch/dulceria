import { Router } from 'express';
import { recordPageView, getAnalyticsSummary, getAlertsConfig, updateAlertsConfig } from '../controllers/analytics.controller';
import { requireAdmin } from '../middleware/auth.middleware';

const router = Router();

router.post('/pageview', recordPageView);                       // público — registrar visita
router.get('/summary', requireAdmin, getAnalyticsSummary);     // admin — estadísticas
router.get('/alerts-config', requireAdmin, getAlertsConfig);   // admin — config alertas
router.put('/alerts-config', requireAdmin, updateAlertsConfig); // admin — actualizar alertas

export default router;
