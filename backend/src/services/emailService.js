const nodemailer = require('nodemailer');
const env = require('../config/env');
const logger = require('../config/logger');
const { createHttpError } = require('../utils/httpError');

let transporter;

const ensureMailConfiguration = () => {
  if (!env.smtpHost || !env.smtpPort || !env.smtpUser || !env.smtpPass || !env.emailFrom) {
    throw createHttpError(
      503,
      'Email delivery is not configured. Set the SMTP environment variables before using email verification.'
    );
  }
};

const getTransporter = () => {
  if (!transporter) {
    ensureMailConfiguration();

    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }

  return transporter;
};

class EmailService {
  async sendAuthCodeEmail({ email, firstName, code, purpose, expiresInMinutes }) {
    const appName = env.appName;
    const actionText = purpose === 'LOGIN' ? 'sign in to your account' : 'verify your email address';
    const subject = purpose === 'LOGIN'
      ? `${appName} sign-in verification code`
      : `${appName} email verification code`;
    const previewText = `Use this code to ${actionText}: ${code}`;
    const recipientName = firstName || 'there';

    await getTransporter().sendMail({
      from: env.emailFrom,
      to: email,
      subject,
      text: [
        `Hi ${recipientName},`,
        '',
        `Use this verification code to ${actionText}: ${code}`,
        '',
        `This code expires in ${expiresInMinutes} minutes.`,
        '',
        `If you did not request this email, you can ignore it.`,
      ].join('\n'),
      html: `
        <div style="font-family:Arial,Helvetica,sans-serif;background:#f7f5ef;padding:32px;color:#0f172a;">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;border:1px solid #e5e7eb;">
            <p style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#0f766e;margin:0 0 20px;">${appName}</p>
            <h1 style="font-size:28px;line-height:1.2;margin:0 0 12px;">Confirm your email</h1>
            <p style="font-size:15px;line-height:1.7;margin:0 0 24px;">Hi ${recipientName}, use the code below to ${actionText}.</p>
            <div style="font-size:34px;font-weight:700;letter-spacing:0.32em;text-align:center;background:#f8fafc;border:1px solid #cbd5e1;border-radius:20px;padding:20px 24px;margin:0 0 24px;">
              ${code}
            </div>
            <p style="font-size:14px;line-height:1.7;margin:0 0 10px;">This code expires in ${expiresInMinutes} minutes.</p>
            <p style="font-size:14px;line-height:1.7;margin:0;color:#475569;">If you did not request this email, you can safely ignore it.</p>
            <div style="display:none;max-height:0;overflow:hidden;">${previewText}</div>
          </div>
        </div>
      `,
    });

    logger.info('Verification email sent.', {
      email,
      purpose,
    });
  }

  async sendGoogleRegistrationEmail({ email, firstName }) {
    const appName = env.appName;
    const recipientName = firstName || 'there';
    const subject = `${appName} account created with Google`;

    await getTransporter().sendMail({
      from: env.emailFrom,
      to: email,
      subject,
      text: [
        `Hi ${recipientName},`,
        '',
        `Your ${appName} account has been created with Google.`,
        '',
        'Head back to the login page and choose "Continue with Google" to sign in.',
        '',
        'If you did not request this account, you can ignore this message.',
      ].join('\n'),
      html: `
        <div style="font-family:Arial,Helvetica,sans-serif;background:#f7f5ef;padding:32px;color:#0f172a;">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;border:1px solid #e5e7eb;">
            <p style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#0f766e;margin:0 0 20px;">${appName}</p>
            <h1 style="font-size:28px;line-height:1.2;margin:0 0 12px;">Your Google account is ready</h1>
            <p style="font-size:15px;line-height:1.7;margin:0 0 18px;">Hi ${recipientName}, your ${appName} workspace account has been created successfully with Google.</p>
            <p style="font-size:15px;line-height:1.7;margin:0 0 24px;">Head back to the login page and click <strong>Continue with Google</strong> any time you want to sign in.</p>
            <p style="font-size:14px;line-height:1.7;margin:0;color:#475569;">If you did not request this account, you can safely ignore this message.</p>
          </div>
        </div>
      `,
    });

    logger.info('Google registration confirmation email sent.', {
      email,
    });
  }

  async sendTaskReminderEmail({ email, firstName, task }) {
    const appName = env.appName;
    const recipientName = firstName || 'there';
    const dueText = task.dueDate ? `Due ${new Date(task.dueDate).toLocaleString()}` : 'No due date set';
    const reminderText = task.reminderAt ? new Date(task.reminderAt).toLocaleString() : 'now';

    await getTransporter().sendMail({
      from: env.emailFrom,
      to: email,
      subject: `${appName} reminder: ${task.title}`,
      text: [
        `Hi ${recipientName},`,
        '',
        `This is your reminder for "${task.title}".`,
        '',
        task.description || 'No additional task description was added.',
        '',
        dueText,
        `Reminder scheduled for ${reminderText}.`,
      ].join('\n'),
      html: `
        <div style="font-family:Arial,Helvetica,sans-serif;background:#f7f5ef;padding:32px;color:#0f172a;">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;border:1px solid #e5e7eb;">
            <p style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#0f766e;margin:0 0 20px;">${appName}</p>
            <h1 style="font-size:28px;line-height:1.2;margin:0 0 12px;">Reminder: ${task.title}</h1>
            <p style="font-size:15px;line-height:1.7;margin:0 0 16px;">Hi ${recipientName}, this is your scheduled reminder for an upcoming task.</p>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:18px;padding:20px;margin:0 0 20px;">
              <p style="margin:0 0 10px;font-size:14px;line-height:1.7;"><strong>Status:</strong> ${task.status}</p>
              <p style="margin:0 0 10px;font-size:14px;line-height:1.7;"><strong>Priority:</strong> ${task.priority}</p>
              <p style="margin:0 0 10px;font-size:14px;line-height:1.7;"><strong>${dueText}</strong></p>
              <p style="margin:0;font-size:14px;line-height:1.7;color:#475569;">${task.description || 'No additional task description was added.'}</p>
            </div>
            <p style="font-size:14px;line-height:1.7;margin:0;color:#475569;">Reminder scheduled for ${reminderText}.</p>
          </div>
        </div>
      `,
    });

    logger.info('Task reminder email sent.', {
      email,
      taskId: task.id,
    });
  }
}

module.exports = new EmailService();
