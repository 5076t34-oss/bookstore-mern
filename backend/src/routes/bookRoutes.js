import { Router } from 'express';
import { listBooks, getBook, createBook, updateBook, deleteBook, listGenres } from '../controllers/bookController.js';
import { protect, requireAdmin } from '../middleware/auth.js';

const router = Router();
const adminOnly = [protect, requireAdmin];

// Anyone can read the catalogue
router.get('/genres', listGenres); // must come before '/:id'
router.get('/', listBooks);
router.get('/:id', getBook);

// Only admins can change it
router.post('/', adminOnly, createBook);
router.put('/:id', adminOnly, updateBook);
router.delete('/:id', adminOnly, deleteBook);

export default router;
