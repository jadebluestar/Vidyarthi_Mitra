const mongoose = require('mongoose');
const Fee = require('../models/Fee');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Get all fees for current user (Student) or all fees (Admin)
exports.getFees = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, feeType } = req.query;
    const isAdmin = req.user && req.user.role === 'admin';

    const query = {};

    // Students can only see their own fees
    if (!isAdmin) {
      query.userId = req.user && req.user.id;
    }

    if (status) query.status = status;
    if (feeType) query.feeType = feeType;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: '-createdAt',
      populate: [{ path: 'userId', select: 'name email studentId' }], // Always populate for debugging
    };

    const fees = await Fee.find(query)
      .populate(options.populate)
      .sort(options.sort)
      .limit(options.limit)
      .skip((options.page - 1) * options.limit);

    const total = await Fee.countDocuments(query);

    res.json({
      success: true,
      data: {
        fees,
        pagination: {
          current: options.page,
          pages: Math.ceil(total / options.limit),
          total,
          limit: options.limit,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fees',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Get fee by ID
exports.getFeeById = async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user && req.user.role === 'admin';

    const query = { _id: id };

    // Students can only see their own fees
    if (!isAdmin) {
      query.userId = req.user && req.user.id;
    }

    const fee = await Fee.findOne(query)
      .populate(isAdmin ? [{ path: 'userId', select: 'name email studentId' }] : []);

    if (!fee) {
      res.status(404).json({
        success: false,
        message: 'Fee not found',
      });
      return;
    }

    res.json({
      success: true,
      data: { fee },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fee',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Create fee (Admin only)
exports.createFee = async (req, res) => {
  try {
    const { userId, ...feeData } = req.body;

    // Check if userId is a valid ObjectId, if not, treat it as studentId
    let user;
    if (mongoose.Types.ObjectId.isValid(userId)) {
      user = await User.findById(userId);
    } else {
      user = await User.findOne({ studentId: userId });
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const fee = new Fee({
      ...feeData,
      userId: user._id,
    });

    await fee.save();
    await fee.populate([{ path: 'userId', select: 'name email studentId' }]);

    // Create notification for the student
    try {
      await Notification.createNotification(
        user._id,
        'New Fee Added',
        `A new ${fee.feeType} fee of ₹${fee.amount} has been added. Due date: ${fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : 'Not specified'}`,
        'fee',
        'medium',
        { feeId: fee._id, amount: fee.amount, dueDate: fee.dueDate }
      );
    } catch (notificationError) {
      console.error('Failed to create fee notification:', notificationError);
      // Don't fail the fee creation if notification fails
    }

    res.status(201).json({
      success: true,
      message: 'Fee created successfully',
      data: { fee },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create fee',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Update fee (Admin only)
exports.updateFee = async (req, res) => {
  try {
    const { id } = req.params;

    const fee = await Fee.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate([{ path: 'userId', select: 'name email studentId' }]);

    if (!fee) {
      res.status(404).json({
        success: false,
        message: 'Fee not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Fee updated successfully',
      data: { fee },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update fee',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Delete fee (Admin only)
exports.deleteFee = async (req, res) => {
  try {
    const { id } = req.params;

    const fee = await Fee.findByIdAndDelete(id);

    if (!fee) {
      res.status(404).json({
        success: false,
        message: 'Fee not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Fee deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete fee',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Make payment for fee
exports.makePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentMethod = 'online', transactionId } = req.body;
    const userId = req.user && req.user.id;

    const fee = await Fee.findById(id);

    if (!fee) {
      res.status(404).json({
        success: false,
        message: 'Fee not found',
      });
      return;
    }

    // Check if user can pay this fee
    if ((req.user && req.user.role !== 'admin') && fee.userId.toString() !== userId) {
      res.status(403).json({
        success: false,
        message: 'You can only pay your own fees',
      });
      return;
    }

    if (fee.status === 'paid') {
      res.status(400).json({
        success: false,
        message: 'Fee is already paid',
      });
      return;
    }

    // Create transaction record
    const transaction = new Transaction({
      userId: fee.userId,
      amount: fee.amount,
      description: `Payment for ${fee.description}`,
      feeId: fee._id,
      paymentMethod,
      transactionId: transactionId || `TXN${Date.now()}`,
      status: 'completed',
    });

    await transaction.save();

    // Update fee payment status
    fee.status = 'paid';
    fee.paidAt = new Date();
    fee.paymentMethod = paymentMethod;
    fee.transactionId = transactionId || `TXN${Date.now()}`;

    await fee.save();

    // Create notification for successful payment to student
    try {
      await Notification.createNotification(
        fee.userId,
        'Payment Successful',
        `Your payment of ₹${fee.amount} for ${fee.description} has been processed successfully.`,
        'fee',
        'low',
        { feeId: fee._id, transactionId: transaction._id, amount: fee.amount }
      );
    } catch (notificationError) {
      console.error('Failed to create payment notification:', notificationError);
      // Don't fail the payment if notification fails
    }

    // Create notification for admin about fee payment
    try {
      const adminUsers = await User.find({ role: 'admin' });
      for (const admin of adminUsers) {
        await Notification.createNotification(
          admin._id,
          'Fee Payment Received',
          `Student ${req.user.name} (${req.user.studentId}) has paid ₹${fee.amount} for ${fee.description}.`,
          'fee',
          'medium',
          { feeId: fee._id, transactionId: transaction._id, studentId: fee.userId, amount: fee.amount }
        );
      }
    } catch (notificationError) {
      console.error('Failed to create admin fee payment notification:', notificationError);
      // Don't fail the payment if notification fails
    }

    res.json({
      success: true,
      message: 'Payment processed successfully',
      data: {
        fee,
        transaction,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to process payment',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Get fee summary for dashboard
exports.getFeeSummary = async (req, res) => {
  try {
    const isAdmin = req.user && req.user.role === 'admin';
    const userId = req.user && req.user.id;

    let matchQuery = {};
    if (!isAdmin) {
      matchQuery.userId = userId;
    }

    const summary = await Fee.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]);

    const overdueFees = await Fee.countDocuments({
      ...matchQuery,
      status: { $in: ['pending', 'overdue'] },
      dueDate: { $lt: new Date() },
    });

    const upcomingFees = await Fee.countDocuments({
      ...matchQuery,
      status: 'pending',
      dueDate: { $gte: new Date(), $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    });

    res.json({
      success: true,
      data: {
        summary,
        overdueFees,
        upcomingFees,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fee summary',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Get payment history
exports.getPaymentHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, fromDate, toDate } = req.query;
    const isAdmin = req.user && req.user.role === 'admin';

    const query = { status: 'completed' };

    // Students can only see their own payment history
    if (!isAdmin) {
      const userFees = await Fee.find({ userId: req.user && req.user.id }).select('_id');
      const feeIds = userFees.map(fee => fee._id);
      query.feeId = { $in: feeIds };
    }

    if (status) query.status = status;
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) query.createdAt.$gte = new Date(fromDate);
      if (toDate) query.createdAt.$lte = new Date(toDate);
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: '-createdAt',
    };

    const payments = await Transaction.find(query)
      .populate('feeId', 'feeType description amount')
      .populate('userId', 'name email studentId')
      .sort(options.sort)
      .limit(options.limit)
      .skip((options.page - 1) * options.limit);

    const total = await Transaction.countDocuments(query);

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          current: options.page,
          pages: Math.ceil(total / options.limit),
          total,
          limit: options.limit,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment history',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Get payment receipt
exports.getPaymentReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user && req.user.role === 'admin';

    const payment = await Transaction.findById(id)
      .populate('feeId', 'feeType description amount dueDate')
      .populate('userId', 'name email studentId profile.department');

    if (!payment) {
      res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
      return;
    }

    // Students can only access their own receipts
    if (!isAdmin && payment.userId._id.toString() !== (req.user && req.user.id)) {
      res.status(403).json({
        success: false,
        message: 'Access denied',
      });
      return;
    }

    // Generate receipt data
    const receipt = {
      receiptNumber: `RCP-${payment._id}`,
      paymentDate: payment.createdAt,
      student: {
        name: payment.userId.name,
        email: payment.userId.email,
        studentId: payment.userId.studentId,
        department: payment.userId.profile && payment.userId.profile.department,
      },
      fee: {
        type: payment.feeId.feeType,
        description: payment.feeId.description,
        amount: payment.amount,
        dueDate: payment.feeId.dueDate,
      },
      payment: {
        method: payment.paymentMethod,
        transactionId: payment.transactionId,
        status: payment.status,
        paidAt: payment.createdAt,
      },
    };

    res.json({
      success: true,
      data: { receipt },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to generate receipt',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};