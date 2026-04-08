const { validationResult } = require('express-validator');
const FinancialRecord = require('../models/FinancialRecord');

const formatErrors = (errors) =>
  errors.array().map((e) => ({ field: e.path, message: e.msg }));

/**
 * POST /api/records
 * Admin only - Create a financial record
 */
const createRecord = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: formatErrors(errors),
      });
    }

    const { amount, type, category, date, notes } = req.body;
    const record = await FinancialRecord.create({
      amount,
      type,
      category,
      date: date || new Date(),
      notes,
      createdBy: req.user._id,
    });

    const populated = await record.populate('createdBy', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Financial record created successfully.',
      data: { record: populated },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/records
 * Viewer, Analyst, Admin - List records with filters and pagination
 */
const getRecords = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: formatErrors(errors),
      });
    }

    const {
      type,
      category,
      startDate,
      endDate,
      search,
      page = 1,
      limit = 20,
      sortBy = 'date',
      order = 'desc',
    } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    if (search) {
      filter.notes = { $regex: search, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOrder = order === 'asc' ? 1 : -1;
    const total = await FinancialRecord.countDocuments(filter);

    const records = await FinancialRecord.find(filter)
      .populate('createdBy', 'name email')
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        records,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/records/:id
 * Viewer, Analyst, Admin - Get single record
 */
const getRecordById = async (req, res, next) => {
  try {
    const record = await FinancialRecord.findById(req.params.id).populate(
      'createdBy',
      'name email'
    );
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    res.status(200).json({ success: true, data: { record } });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/records/:id
 * Admin only - Update a record
 */
const updateRecord = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: formatErrors(errors),
      });
    }

    const { amount, type, category, date, notes } = req.body;
    const updateFields = {};
    if (amount !== undefined) updateFields.amount = amount;
    if (type !== undefined) updateFields.type = type;
    if (category !== undefined) updateFields.category = category;
    if (date !== undefined) updateFields.date = date;
    if (notes !== undefined) updateFields.notes = notes;

    const record = await FinancialRecord.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Record updated successfully.',
      data: { record },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/records/:id
 * Admin only - Soft delete a record
 */
const deleteRecord = async (req, res, next) => {
  try {
    const record = await FinancialRecord.findByIdAndUpdate(
      req.params.id,
      { $set: { isDeleted: true, deletedAt: new Date() } },
      { new: true }
    );

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Record deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createRecord, getRecords, getRecordById, updateRecord, deleteRecord };
