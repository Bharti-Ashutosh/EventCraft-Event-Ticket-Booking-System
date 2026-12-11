import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/BookingController';

export function createBookingRouter(
  bookingController: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', bookingController.getMyBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}
