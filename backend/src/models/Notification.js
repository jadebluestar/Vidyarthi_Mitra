const mongoose = require('mongoose');
const { Schema } = mongoose;

const NotificationSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: [1000, 'Message cannot exceed 1000 characters'],
  },
  type: {
    type: String,
    required: true,
    enum: [
      'academic',
      'hostel',
      'fee',
      'library',
      'placement',
      'exam',
      'general',
      'system'
    ],
    index: true,
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
    index: true,
  },
  status: {
    type: String,
    enum: ['unread', 'read', 'archived'],
    default: 'unread',
    index: true,
  },
  data: {
    type: Schema.Types.Mixed,
    default: {},
  },
  // Email and SMS notification channels
  channels: {
    type: [String],
    enum: ['websocket', 'email', 'sms'],
    default: ['websocket'],
  },
  deliveryStatus: {
    websocket: {
      status: {
        type: String,
        enum: ['pending', 'sent', 'failed'],
        default: 'pending',
      },
      sentAt: Date,
      error: String,
    },
    email: {
      status: {
        type: String,
        enum: ['pending', 'sent', 'failed'],
        default: 'pending',
      },
      sentAt: Date,
      error: String,
    },
    sms: {
      status: {
        type: String,
        enum: ['pending', 'sent', 'failed'],
        default: 'pending',
      },
      sentAt: Date,
      error: String,
    },
  },
  recipientCount: {
    type: Number,
    default: 1,
  },
  audience: {
    type: String,
    enum: ['all', 'students', 'faculty', 'staff'],
    default: 'all',
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
  },
}, {
  timestamps: true,
});

// Indexes for better query performance
NotificationSchema.index({ userId: 1, status: 1 });
NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ type: 1, createdAt: -1 });
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Static method to create notification
NotificationSchema.statics.createNotification = async function(userId, title, message, type, priority = 'medium', data = {}, channels = ['websocket']) {
  const notification = new this({
    userId,
    title,
    message,
    type,
    priority,
    data,
    channels,
  });

  await notification.save();
  return notification;
};

// Instance method to mark as read
NotificationSchema.methods.markAsRead = function() {
  this.status = 'read';
  return this.save();
};

// Instance method to archive
NotificationSchema.methods.archive = function() {
  this.status = 'archived';
  return this.save();
};

module.exports = mongoose.model('Notification', NotificationSchema);