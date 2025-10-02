const twilio = require('twilio');

// Initialize Twilio client only if credentials are available
let client = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
}

// Send SMS notification
const sendSMSNotification = async (to, message) => {
  try {
    if (!client) {
      return { success: false, error: 'Twilio client not configured' };
    }

    // Ensure phone number has country code
    const phoneNumber = to.startsWith('+') ? to : `+91${to}`;

    const sms = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber,
    });

    console.log('SMS sent successfully:', sms.sid);
    return { success: true, messageId: sms.sid };
  } catch (error) {
    console.error('SMS sending failed:', error);
    return { success: false, error: error.message };
  }
};

// Send bulk SMS notifications
const sendBulkSMSNotifications = async (phoneNumbers, message) => {
  const results = [];

  for (const phoneNumber of phoneNumbers) {
    try {
      const result = await sendSMSNotification(phoneNumber, message);
      results.push({
        phoneNumber,
        success: result.success,
        messageId: result.messageId,
        error: result.error,
      });
    } catch (error) {
      results.push({
        phoneNumber,
        success: false,
        error: error.message,
      });
    }
  }

  return results;
};

// Generate SMS message for notifications
const generateNotificationSMS = (title, message, type = 'general') => {
  // SMS messages should be concise (under 160 characters when possible)
  const prefix = getTypePrefix(type);
  const fullMessage = `${prefix} ${title}: ${message}`;

  // Truncate if too long (Twilio allows up to 1600 characters, but keep it reasonable)
  return fullMessage.length > 160 ? fullMessage.substring(0, 157) + '...' : fullMessage;
};

// Get type-specific prefix for SMS
const getTypePrefix = (type) => {
  const prefixes = {
    general: '📢',
    academic: '📚',
    fee: '💰',
    hostel: '🏠',
    placement: '💼',
    library: '📖',
    urgent: '🚨',
  };

  return prefixes[type] || prefixes.general;
};

// Validate phone number format
const validatePhoneNumber = (phoneNumber) => {
  // Basic validation for Indian phone numbers
  const cleanNumber = phoneNumber.replace(/\D/g, '');
  return cleanNumber.length === 10 || cleanNumber.length === 12 || cleanNumber.length === 13;
};

module.exports = {
  sendSMSNotification,
  sendBulkSMSNotifications,
  generateNotificationSMS,
  validatePhoneNumber,
};