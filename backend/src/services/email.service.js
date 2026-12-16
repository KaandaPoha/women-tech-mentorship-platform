const nodemailer = require('nodemailer');
const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, NODE_ENV } = require('../config/env');

/**
 * Create a reusable transporter. In development, logs to console instead of sending.
 */
const createTransporter = () => {
  if (NODE_ENV === 'development' || !EMAIL_USER) {
    return null; // Will log instead
  }
  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    secure: EMAIL_PORT === '465',
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });
};

const transporter = createTransporter();

/**
 * Send an email notification.
 */
const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    console.log('📧 [DEV] Email to:', to);
    console.log('📧 [DEV] Subject:', subject);
    console.log('📧 [DEV] Body:', html);
    return;
  }

  await transporter.sendMail({
    from: `"EmpowerHer Mentorship" <${EMAIL_USER}>`,
    to,
    subject,
    html,
  });
};

/**
 * Email templates
 */
const sendBookingConfirmation = async (learnerEmail, mentorName, date, time) => {
  await sendEmail({
    to: learnerEmail,
    subject: '✅ Your mentorship session is confirmed!',
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 32px;">
        <h2 style="color: #6C2BD9;">Session Confirmed! 🎉</h2>
        <p>Your mentorship session with <strong>${mentorName}</strong> has been confirmed.</p>
        <div style="background: #F3EAFF; border-radius: 12px; padding: 20px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Date:</strong> ${date}</p>
          <p style="margin: 4px 0;"><strong>Time:</strong> ${time}</p>
        </div>
        <p>Get ready to learn and grow! 💜</p>
        <p style="color: #64748B; font-size: 14px;">— The EmpowerHer Team</p>
      </div>
    `,
  });
};

const sendBookingNotification = async (mentorEmail, learnerName, date, time, topic) => {
  await sendEmail({
    to: mentorEmail,
    subject: '📅 New mentorship session request',
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 32px;">
        <h2 style="color: #6C2BD9;">New Session Request 📬</h2>
        <p><strong>${learnerName}</strong> would like to book a session with you.</p>
        <div style="background: #F3EAFF; border-radius: 12px; padding: 20px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Date:</strong> ${date}</p>
          <p style="margin: 4px 0;"><strong>Time:</strong> ${time}</p>
          <p style="margin: 4px 0;"><strong>Topic:</strong> ${topic}</p>
        </div>
        <p>Log in to your dashboard to accept or decline this request.</p>
        <p style="color: #64748B; font-size: 14px;">— The EmpowerHer Team</p>
      </div>
    `,
  });
};

const sendVerificationEmail = async (email, firstName, rawToken) => {
  const { CLIENT_URL } = require('../config/env');
  const verifyLink = `${CLIENT_URL}/verify-email?token=${rawToken}`;

  await sendEmail({
    to: email,
    subject: '📧 Verify your EmpowerHer email address',
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 32px;">
        <h2 style="color: #6C2BD9;">Welcome to EmpowerHer, ${firstName}! 💜</h2>
        <p>Thank you for joining our community of women in tech. Please verify your email address to activate your account.</p>
        <div style="text-align: center; margin: 32px 0;">
          <a href="${verifyLink}" style="background: #6C2BD9; color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 16px; display: inline-block;">
            ✅ Verify My Email
          </a>
        </div>
        <p style="color: #64748B; font-size: 13px;">This link expires in <strong>24 hours</strong>. If you did not create an account, you can safely ignore this email.</p>
        <p style="color: #64748B; font-size: 12px; word-break: break-all;">Or copy this link: ${verifyLink}</p>
        <p style="color: #64748B; font-size: 14px;">— The EmpowerHer Team</p>
      </div>
    `,
  });
};

module.exports = { sendEmail, sendBookingConfirmation, sendBookingNotification, sendVerificationEmail };
