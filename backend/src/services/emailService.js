const sgMail = require('@sendgrid/mail');
const nodemailer = require('nodemailer');

// Set SendGrid API key if available
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// Create nodemailer transporter for SMTP fallback
const createSMTPTransporter = () => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return null;
};

// Send email notification
const sendEmailNotification = async (to, subject, htmlContent, textContent = null) => {
  try {
    // Try SMTP (Gmail) first
    const transporter = createSMTPTransporter();
    if (transporter) {
      const mailOptions = {
        from: `"${process.env.EMAIL_FROM_NAME || 'Student Portal'}" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
        to,
        subject,
        html: htmlContent,
        text: textContent || htmlContent.replace(/<[^>]*>/g, ''),
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('Email sent successfully via SMTP:', result.messageId);
      return { success: true, messageId: result.messageId, provider: 'smtp' };
    }

    // Fallback to SendGrid
    if (process.env.SENDGRID_API_KEY) {
      const msg = {
        to,
        from: {
          email: process.env.SENDGRID_FROM_EMAIL || 'noreply@studentportal.com',
          name: process.env.FROM_NAME || 'Student Portal'
        },
        subject,
        html: htmlContent,
        text: textContent || htmlContent.replace(/<[^>]*>/g, ''), // Strip HTML tags for text version
      };

      const result = await sgMail.send(msg);
      console.log('Email sent successfully via SendGrid:', result[0]?.headers?.['x-message-id']);
      return { success: true, messageId: result[0]?.headers?.['x-message-id'], provider: 'sendgrid' };
    }

    return { success: false, error: 'No email service configured (SMTP settings or SendGrid API key required)' };
  } catch (error) {
    console.error('Email sending failed:', error);
    return { success: false, error: error.message };
  }
};

// Send bulk email notifications
const sendBulkEmailNotifications = async (emails, subject, htmlContent, textContent = null) => {
  const results = [];

  for (const email of emails) {
    try {
      const result = await sendEmailNotification(email, subject, htmlContent, textContent);
      results.push({
        email,
        success: result.success,
        messageId: result.messageId,
        error: result.error,
      });
    } catch (error) {
      results.push({
        email,
        success: false,
        error: error.message,
      });
    }
  }

  return results;
};

// Generate HTML email template for notifications
const generateNotificationEmailTemplate = (title, message, type = 'general') => {
  const typeColors = {
    general: '#3B82F6',
    academic: '#10B981',
    fee: '#F59E0B',
    hostel: '#8B5CF6',
    placement: '#6366F1',
    library: '#06B6D4',
    urgent: '#EF4444',
  };

  const color = typeColors[type] || typeColors.general;

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          background-color: #f8f9fa;
        }
        .container {
          background-color: white;
          margin: 20px;
          padding: 30px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
          background: linear-gradient(135deg, ${color}, ${color}dd);
          color: white;
          padding: 20px;
          border-radius: 8px 8px 0 0;
          margin: -30px -30px 20px -30px;
        }
        .content {
          padding: 20px 0;
        }
        .footer {
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #eee;
          color: #666;
          font-size: 14px;
        }
        .button {
          display: inline-block;
          background-color: ${color};
          color: white;
          padding: 12px 24px;
          text-decoration: none;
          border-radius: 6px;
          margin: 10px 0;
          font-weight: bold;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="margin: 0; font-size: 24px;">${title}</h1>
        </div>
        <div class="content">
          <p style="font-size: 16px; margin-bottom: 20px;">${message}</p>
        </div>
        <div class="footer">
          <p>This is an automated notification from the Student Portal.</p>
          <p>If you have any questions, please contact the administration.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

module.exports = {
  sendEmailNotification,
  sendBulkEmailNotifications,
  generateNotificationEmailTemplate,
};