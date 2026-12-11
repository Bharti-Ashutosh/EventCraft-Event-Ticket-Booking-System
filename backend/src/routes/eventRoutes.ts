import { RequestHandler, Router } from 'express';
import { EventController } from '../controllers/EventController';
import { requireAdmin } from '../middleware/authMiddleware';

export function createEventRouter(
  eventController: EventController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/search', eventController.search);
  router.get('/', eventController.listUpcoming);
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);

  return router;
}
