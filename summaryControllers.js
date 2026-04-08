const FinancialRecord = require('../models/FinancialRecord');

/**
 * GET /api/summary/overview
 * Analyst, Admin - Returns total income, expenses, and net balance
 */
const getOverview = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = buildDateFilter(startDate, endDate);

    const result = await FinancialRecord.aggregate([
      { $match: { isDeleted: false, ...dateFilter } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = { totalIncome: 0, totalExpenses: 0, incomeCount: 0, expenseCount: 0 };

    result.forEach(({ _id, total, count }) => {
      if (_id === 'income') {
        summary.totalIncome = total;
        summary.incomeCount = count;
      } else {
        summary.totalExpenses = total;
        summary.expenseCount = count;
      }
    });

    summary.netBalance = summary.totalIncome - summary.totalExpenses;

    res.status(200).json({ success: true, data: { overview: summary } });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/summary/by-category
 * Analyst, Admin - Returns totals grouped by category
 */
const getByCategory = async (req, res, next) => {
  try {
    const { startDate, endDate, type } = req.query;
    const matchFilter = { isDeleted: false, ...buildDateFilter(startDate, endDate) };
    if (type) matchFilter.type = type;

    const result = await FinancialRecord.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: { category: '$category', type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const formatted = result.map((r) => ({
      category: r._id.category,
      type: r._id.type,
      total: r.total,
      count: r.count,
    }));

    res.status(200).json({ success: true, data: { categories: formatted } });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/summary/monthly-trends
 * Analyst, Admin - Monthly income vs expense trend
 */
const getMonthlyTrends = async (req, res, next) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    const result = await FinancialRecord.aggregate([
      {
        $match: {
          isDeleted: false,
          date: {
            $gte: new Date(`${year}-01-01`),
            $lte: new Date(`${year}-12-31T23:59:59`),
          },
        },
      },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]);

    // Build 12-month structure
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      monthName: new Date(year, i, 1).toLocaleString('default', { month: 'long' }),
      income: 0,
      expense: 0,
      net: 0,
    }));

    result.forEach(({ _id, total }) => {
      const monthData = months[_id.month - 1];
      if (_id.type === 'income') monthData.income = total;
      else monthData.expense = total;
      monthData.net = monthData.income - monthData.expense;
    });

    res.status(200).json({
      success: true,
      data: { year: parseInt(year), trends: months },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/summary/recent
 * All roles - Last N transactions
 */
const getRecentActivity = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const records = await FinancialRecord.find()
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.status(200).json({
      success: true,
      data: { records },
    });
  } catch (error) {
    next(error);
  }
};

// Helper
const buildDateFilter = (startDate, endDate) => {
  const filter = {};
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }
  return filter;
};

module.exports = { getOverview, getByCategory, getMonthlyTrends, getRecentActivity };
