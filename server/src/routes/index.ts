import { Router } from 'express';
import { getAccountsHandler } from '../controllers/accountController.js';
import { getAlertsHandler, resolveAlertHandler } from '../controllers/alertController.js';
import { getAnalyticsSummaryHandler } from '../controllers/analyticsController.js';
import {
  getSimulatorStatusHandler,
  toggleSimulatorHandler,
  triggerAttackHandler,
} from '../controllers/simulatorController.js';
import {
  evaluateTransactionHandler,
  getTransactionsHandler,
} from '../controllers/transactionController.js';

const router = Router();

// Transactions
router.post('/transactions/evaluate', evaluateTransactionHandler);
router.get('/transactions', getTransactionsHandler);

// Accounts
router.get('/accounts', getAccountsHandler);

// Analytics
router.get('/analytics/summary', getAnalyticsSummaryHandler);

// Alerts
router.get('/alerts', getAlertsHandler);
router.patch('/alerts/:id/resolve', resolveAlertHandler);

// Simulator
router.get('/simulator/status', getSimulatorStatusHandler);
router.post('/simulator/toggle', toggleSimulatorHandler);
router.post('/simulator/attack', triggerAttackHandler);

export default router;
