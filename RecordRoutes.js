const express = require('express');
const router = express.Router();
const {
  createRecord,
  getRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
} = require('../controllers/recordController');
const { protect, authorize } = require('../middleware/auth');
const {
  createRecordValidation,
  updateRecordValidation,
  filterRecordValidation,
} = require('../validators/recordValidator');

router.use(protect);

// All authenticated roles can read records
router.get('/', authorize('viewer', 'analyst', 'admin'), filterRecordValidation, getRecords);
router.get('/:id', authorize('viewer', 'analyst', 'admin'), getRecordById);

// Only admin can create, update, delete
router.post('/', authorize('admin'), createRecordValidation, createRecord);
router.put('/:id', authorize('admin'), updateRecordValidation, updateRecord);
router.delete('/:id', authorize('admin'), deleteRecord);

module.exports = router;
