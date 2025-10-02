const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendBulkEmailNotifications, generateNotificationEmailTemplate } = require('../services/emailService');
const { sendBulkSMSNotifications, generateNotificationSMS } = require('../services/smsService');

// Get notifications for current user
exports.getUserNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, type } = req.query;
    const userId = req.user && req.user.id;

    const query = { userId };

    if (status) query.status = status;
    if (type) query.type = type;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: '-createdAt',
    };

    const notifications = await Notification.find(query)
      .sort(options.sort)
      .limit(options.limit)
      .skip((options.page - 1) * options.limit);

    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({ userId, status: 'unread' });

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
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
      message: 'Failed to fetch notifications',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Get notification by ID
exports.getNotificationById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user && req.user.id;

    const notification = await Notification.findOne({ _id: id, userId });

    if (!notification) {
      res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
      return;
    }

    res.json({
      success: true,
      data: { notification },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Mark notification as read
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user && req.user.id;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId },
      { status: 'read' },
      { new: true }
    );

    if (!notification) {
      res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: { notification },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Mark all notifications as read
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user && req.user.id;

    await Notification.updateMany(
      { userId, status: 'unread' },
      { status: 'read' }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to mark notifications as read',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Archive notification
exports.archiveNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user && req.user.id;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId },
      { status: 'archived' },
      { new: true }
    );

    if (!notification) {
      res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Notification archived',
      data: { notification },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to archive notification',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Create notification (Admin/Internal use)
exports.createNotification = async (req, res) => {
  try {
    const { userId, title, message, type, priority, data } = req.body;

    const notification = await Notification.createNotification(
      userId,
      title,
      message,
      type,
      priority,
      data
    );

    // Emit real-time notification via WebSocket
    if (global.io) {
      global.io.to(`user_${userId}`).emit('newNotification', {
        notification,
        unreadCount: await Notification.countDocuments({ userId, status: 'unread' }),
      });
    }

    res.status(201).json({
      success: true,
      message: 'Notification created successfully',
      data: { notification },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create notification',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Broadcast notification to all users (Admin only)
// Broadcast notification to all users (Admin only)
// Broadcast notification to all users (Admin only)
exports.broadcastNotification = async (req, res) => {
  try {

    const { title, message, type, priority, data, targetUsers, channels } = req.body;

    // Default channels if not specified
    const notificationChannels = channels || ['websocket'];
    console.log('Notification channels:', notificationChannels);

    let userIds = [];
    let users = [];

    console.log('Target users parameter:', targetUsers);

    if (targetUsers === 'all') {
      // Send to all active users regardless of role
      users = await User.find({ isActive: true }, '_id name email profile.phone role');
      userIds = users.map(user => user._id);
      console.log(`Found ${users.length} active users for 'all' target`);
    } else if (targetUsers === 'students') {
      users = await User.find({ role: 'student', isActive: true }, '_id name email profile.phone');
      userIds = users.map(user => user._id);
      console.log(`Found ${users.length} active students`);
    } else if (targetUsers === 'faculty') {
      users = await User.find({ role: 'faculty', isActive: true }, '_id name email profile.phone');
      userIds = users.map(user => user._id);
      console.log(`Found ${users.length} active faculty`);
    } else if (targetUsers === 'staff') {
      users = await User.find({ role: 'staff', isActive: true }, '_id name email profile.phone');
      userIds = users.map(user => user._id);
      console.log(`Found ${users.length} active staff`);
    } else if (Array.isArray(targetUsers)) {
      users = await User.find({ _id: { $in: targetUsers }, isActive: true }, '_id name email profile.phone');
      userIds = users.map(user => user._id);
      console.log(`Found ${users.length} users from array`);
    } else {
      // Default to students if no valid target specified
      users = await User.find({ role: 'student', isActive: true }, '_id name email profile.phone');
      userIds = users.map(user => user._id);
      console.log(`Defaulting to students, found ${users.length} active students`);
    }

    console.log('Users found:', users.map(u => ({ name: u.name, email: u.email, role: u.role })));

    const notifications = [];

    // Create notifications for each user
    for (const userId of userIds) {
      const notification = await Notification.createNotification(
        userId,
        title,
        message,
        type,
        priority,
        data,
        notificationChannels
      );

      // Set recipient count and audience for admin display
      notification.recipientCount = userIds.length;
      notification.audience = targetUsers === 'all' ? 'all' : targetUsers === 'students' ? 'students' : targetUsers === 'faculty' ? 'faculty' : targetUsers === 'staff' ? 'staff' : 'all';

      await notification.save();
      notifications.push(notification);
    }

    // Send via WebSocket if included in channels
    if (notificationChannels.includes('websocket') && global.io) {
      for (const userId of userIds) {
        const userNotifications = notifications.filter(n => n.userId.toString() === userId.toString());
        if (userNotifications.length > 0) {
          global.io.to(`user_${userId}`).emit('newNotification', {
            notification: userNotifications[0],
            unreadCount: await Notification.countDocuments({ userId, status: 'unread' }),
          });
        }
      }
    }

    // Send via Email if included in channels
    if (notificationChannels.includes('email')) {
      try {
        const emailUsers = users.filter(user => user.email);

        if (emailUsers.length > 0) {
          const htmlContent = generateNotificationEmailTemplate(title, message, type);
          const emails = emailUsers.map(user => user.email);

          const emailResults = await sendBulkEmailNotifications(emails, title, htmlContent);

          // Update notification delivery status for emails
          for (let i = 0; i < emailUsers.length; i++) {
            const user = emailUsers[i];
            const result = emailResults[i];
            const notification = notifications.find(n => n.userId.toString() === user._id.toString());

            if (notification) {
              notification.deliveryStatus.email.status = result.success ? 'sent' : 'failed';
              notification.deliveryStatus.email.sentAt = result.success ? new Date() : undefined;
              notification.deliveryStatus.email.error = result.error;
              await notification.save();
            }
          }
        } else {
          // Mark all email deliveries as failed since no users have emails
          for (const notification of notifications) {
            notification.deliveryStatus.email.status = 'failed';
            notification.deliveryStatus.email.error = 'No users with email addresses found';
            await notification.save();
          }
        }
      } catch (error) {
        console.error('Email sending failed:', error);
        // Mark all email deliveries as failed
        for (const notification of notifications) {
          notification.deliveryStatus.email.status = 'failed';
          notification.deliveryStatus.email.error = error.message;
          await notification.save();
        }
      }
    }

    // Send via SMS if included in channels
    if (notificationChannels.includes('sms')) {
      try {
        const smsUsers = users.filter(user => user.profile && user.profile.phone);

        if (smsUsers.length > 0) {
          const smsMessage = generateNotificationSMS(title, message, type);
          const phoneNumbers = smsUsers.map(user => user.profile.phone);

          const smsResults = await sendBulkSMSNotifications(phoneNumbers, smsMessage);

          // Update notification delivery status for SMS
          for (let i = 0; i < smsUsers.length; i++) {
            const user = smsUsers[i];
            const result = smsResults[i];
            const notification = notifications.find(n => n.userId.toString() === user._id.toString());

            if (notification) {
              notification.deliveryStatus.sms.status = result.success ? 'sent' : 'failed';
              notification.deliveryStatus.sms.sentAt = result.success ? new Date() : undefined;
              notification.deliveryStatus.sms.error = result.error;
              await notification.save();
            }
          }
        } else {
          // Mark all SMS deliveries as failed since no users have phones
          for (const notification of notifications) {
            notification.deliveryStatus.sms.status = 'failed';
            notification.deliveryStatus.sms.error = 'No users with phone numbers found';
            await notification.save();
          }
        }
      } catch (error) {
        console.error('SMS sending failed:', error);
        // Mark all SMS deliveries as failed
        for (const notification of notifications) {
          notification.deliveryStatus.sms.status = 'failed';
          notification.deliveryStatus.sms.error = error.message;
          await notification.save();
        }
      }
    }

    // Update websocket delivery status
    if (notificationChannels.includes('websocket')) {
      for (const notification of notifications) {
        notification.deliveryStatus.websocket.status = 'sent';
        notification.deliveryStatus.websocket.sentAt = new Date();
        await notification.save();
      }
    }

    console.log(`Broadcast completed: ${notifications.length} notifications created`);
    console.log(`Channels used: ${notificationChannels.join(', ')}`);

    res.status(201).json({
      success: true,
      message: `Notification sent to ${notifications.length} users via ${notificationChannels.join(', ')}`,
      data: {
        notifications,
        channels: notificationChannels,
        recipientCount: notifications.length
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to broadcast notification',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Get notification statistics
exports.getNotificationStats = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const isAdmin = req.user && req.user.role === 'admin';

    if (!isAdmin) {
      // Student stats
      const unreadCount = await Notification.countDocuments({ userId, status: 'unread' });
      const totalCount = await Notification.countDocuments({ userId });

      res.json({
        success: true,
        data: {
          unreadCount,
          totalCount,
          readCount: totalCount - unreadCount,
        },
      });
    } else {
      // Admin stats
      const totalNotifications = await Notification.countDocuments();
      const unreadNotifications = await Notification.countDocuments({ status: 'unread' });
      const usersWithUnread = await Notification.distinct('userId', { status: 'unread' });

      res.json({
        success: true,
        data: {
          totalNotifications,
          unreadNotifications,
          usersWithUnread: usersWithUnread.length,
        },
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification statistics',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Get all notifications (Admin only)
exports.getAllNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, type, userId } = req.query;

    const query = {};
    if (status) query.status = status;
    if (type) query.type = type;
    if (userId) query.userId = userId;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: '-createdAt',
      populate: [{ path: 'userId', select: 'name email studentId' }],
    };

    const notifications = await Notification.find(query)
      .populate(options.populate)
      .sort(options.sort)
      .limit(options.limit)
      .skip((options.page - 1) * options.limit);

    const total = await Notification.countDocuments(query);

    res.json({
      success: true,
      data: {
        notifications,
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
      message: 'Failed to fetch all notifications',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Send bulk notifications (Admin only)
exports.sendBulkNotifications = async (req, res) => {
  try {
    const { notifications } = req.body;

    if (!Array.isArray(notifications) || notifications.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Notifications array is required',
      });
    }

    const createdNotifications = [];

    for (const notificationData of notifications) {
      const { userId, title, message, type, priority, data } = notificationData;

      const notification = await Notification.createNotification(
        userId,
        title,
        message,
        type,
        priority,
        data
      );
      createdNotifications.push(notification);

      // Emit real-time notification
      if (global.io) {
        global.io.to(`user_${userId}`).emit('newNotification', {
          notification,
          unreadCount: await Notification.countDocuments({ userId, status: 'unread' }),
        });
      }
    }

    res.status(201).json({
      success: true,
      message: `${createdNotifications.length} notifications sent successfully`,
      data: { notifications: createdNotifications },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send bulk notifications',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Get unread count for current user
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    const unreadCount = await Notification.countDocuments({ userId, status: 'unread' });

    res.json({
      success: true,
      data: { unreadCount },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Update notification (Admin only)
exports.updateNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const notification = await Notification.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate('userId', 'name email studentId');

    if (!notification) {
      res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Notification updated successfully',
      data: { notification },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update notification',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Delete user's own notification
exports.deleteUserNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user && req.user.id;

    const notification = await Notification.findOneAndDelete({ _id: id, userId });

    if (!notification) {
      res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};

// Delete notification (Admin only)
exports.deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findByIdAndDelete(id);

    if (!notification) {
      res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  }
};