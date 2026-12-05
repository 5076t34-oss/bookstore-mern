import { Router } from 'express';
import {
  createOrder, myOrders, getOrder, cancelMyOrder, listOrders, updateStatus,
} from '../controllers/orderController.js';
import { protect, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(protect); // every order route needs a logged-in user

router.post('/', createOrder);
router.get('/mine', myOrders); // must come before '/:id'
router.get('/', requireAdmin, listOrders);
router.get('/:id', getOrder);
router.patch('/:id/cancel', cancelMyOrder);
router.patch('/:id/status', requireAdmin, updateStatus);

export default router;
