import { Router } from 'express';
import { listBooks, getBook, createBook, updateBook, deleteBook, listGenres } from '../controllers/bookController.js';

const router = Router();

router.get('/genres', listGenres); // must come before '/:id'
router.route('/').get(listBooks).post(createBook);
router.route('/:id').get(getBook).put(updateBook).delete(deleteBook);

export default router;
