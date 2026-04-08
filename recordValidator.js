const { body, query, param } = require('express-validator');
const { CATEGORIES } = require('../models/FinancialRecord');

const createRecordValidation = [
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('type')
    .notEmpty().withMessage('Type is required')
    .isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('category')
    .notEmpty().withMessage('Category is required')
    .isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('date')
    .optional()
    .isISO8601().withMessage('Date must be a valid ISO 8601 date'),
  body('notes')
    .optional()
    .isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters'),
];

const updateRecordValidation = [
  param('id').isMongoId().withMessage('Invalid record ID'),
  body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('date').optional().isISO8601().withMessage('Invalid date format'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes too long'),
];

const filterRecordValidation = [
  query('type').optional().isIn(['income', 'expense']).withMessage('Invalid type filter'),
  query('category').optional().isIn(CATEGORIES).withMessage('Invalid category filter'),
  query('startDate').optional().isISO8601().withMessage('Invalid startDate format'),
  query('endDate').optional().isISO8601().withMessage('Invalid endDate format'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
];

module.exports = { createRecordValidation, updateRecordValidation, filterRecordValidation };
