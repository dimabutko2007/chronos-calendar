import env from '../config/env.js';
import { getMailerTransporter } from '../config/mailer.js';

async function sendSafeMail({ to, subject, html, text }) {
  try {
    const transporter = getMailerTransporter();
    await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.warn(`[Mailer] Failed to send email to ${to}: ${err.message}`);
    return false;
  }
}

export const emailService = {
  async sendInvitation({ toEmail, inviter, title, kind, actionUrl }) {
    const escape = (value) => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const message = `${escape(inviter)} invited you to the ${kind} <strong>${escape(title)}</strong>. Open the link and sign in to accept the invitation.`;
    const html = `<div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5dfd3; border-radius: 12px; overflow: hidden; background: #FAF6EE; color: #1C1917;"><div style="background: #1C1917; padding: 16px 24px; border-bottom: 4px solid #F5B800;"><h2 style="margin: 0; color: #F5B800;">CHRONOS EXPEDITION CALENDAR</h2></div><div style="padding: 24px;"><p>${message}</p><a href="${actionUrl}" style="display: inline-block; margin-top: 16px; padding: 10px 20px; background: #F5B800; color: #1C1917; font-weight: bold; text-decoration: none; border-radius: 8px;">Accept Invitation</a></div></div>`;
    return sendSafeMail({ to: toEmail, subject: `Chronos ${kind} invitation`, text: `${inviter} invited you to the ${kind} "${title}". Open ${actionUrl}`, html });
  },
  async sendAccountMail({ toEmail, subject, message, actionUrl, actionLabel }) {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5dfd3; border-radius: 12px; overflow: hidden; background: #FAF6EE; color: #1C1917;">
        <div style="background: #1C1917; padding: 16px 24px; border-bottom: 4px solid #F5B800;"><h2 style="margin: 0; color: #F5B800;">CHRONOS EXPEDITION CALENDAR</h2></div>
        <div style="padding: 24px;"><p>${message}</p>${actionUrl ? `<a href="${actionUrl}" style="display: inline-block; margin-top: 16px; padding: 10px 20px; background: #F5B800; color: #1C1917; font-weight: bold; text-decoration: none; border-radius: 8px;">${actionLabel}</a>` : ''}</div>
      </div>`;
    return sendSafeMail({ to: toEmail, subject, text: `${message}${actionUrl ? ` ${actionUrl}` : ''}`, html });
  },
  async sendEventInvite({ toEmail, event, inviter }) {
    const startStr = new Date(event.startDate).toUTCString();
    const subject = `Chronos Expedition Invite: ${event.title}`;
    const eventUrl = `${env.clientUrl}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5dfd3; border-radius: 12px; overflow: hidden; background: #FAF6EE; color: #1C1917;">
        <div style="background: #1C1917; padding: 16px 24px; border-bottom: 4px solid #F5B800;">
          <h2 style="margin: 0; color: #F5B800; letter-spacing: 0.5px;">CHRONOS EXPEDITION CALENDAR</h2>
        </div>
        <div style="padding: 24px;">
          <p style="margin-top: 0;"><strong>${inviter.login}</strong> invited you to an ${event.category}:</p>
          <h3 style="margin: 8px 0 12px; color: #1C1917;">${event.title}</h3>
          <p style="margin: 4px 0; color: #57534E;"><strong>When:</strong> ${startStr}</p>
          ${event.description ? `<p style="margin: 12px 0; padding: 12px; background: #fff; border-radius: 8px; border: 1px solid #e5dfd3;">${event.description}</p>` : ''}
          <a href="${eventUrl}" style="display: inline-block; margin-top: 16px; padding: 10px 20px; background: #F5B800; color: #1C1917; font-weight: bold; text-decoration: none; border-radius: 8px;">Open in Chronos</a>
        </div>
      </div>
    `;

    await sendSafeMail({
      to: toEmail,
      subject,
      text: `${inviter.login} invited you to "${event.title}" on ${startStr}. Open ${eventUrl}`,
      html,
    });
  },

  async sendEventReminder({ toEmail, event }) {
    const startStr = new Date(event.startDate).toUTCString();
    const subject = `Reminder: ${event.title} starts soon`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5dfd3; border-radius: 12px; overflow: hidden; background: #FAF6EE; color: #1C1917;">
        <div style="background: #1C1917; padding: 16px 24px; border-bottom: 4px solid #F5B800;">
          <h2 style="margin: 0; color: #F5B800;">CHRONOS EXPEDITION ALERT</h2>
        </div>
        <div style="padding: 24px;">
          <p style="margin-top: 0;">Upcoming <strong>${event.category}</strong> reminder:</p>
          <h3 style="margin: 8px 0 12px;">${event.title}</h3>
          <p style="margin: 4px 0; color: #57534E;"><strong>Scheduled:</strong> ${startStr}</p>
          <a href="${env.clientUrl}" style="display: inline-block; margin-top: 16px; padding: 10px 20px; background: #F5B800; color: #1C1917; font-weight: bold; text-decoration: none; border-radius: 8px;">View Schedule</a>
        </div>
      </div>
    `;

    await sendSafeMail({
      to: toEmail,
      subject,
      text: `Upcoming ${event.category}: "${event.title}" at ${startStr}.`,
      html,
    });
  },

  async sendCalendarShareNotice({ toEmail, calendar, owner, role }) {
    const subject = `${owner.login} shared calendar "${calendar.title}" with you`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5dfd3; border-radius: 12px; overflow: hidden; background: #FAF6EE; color: #1C1917;">
        <div style="background: #1C1917; padding: 16px 24px; border-bottom: 4px solid #F5B800;">
          <h2 style="margin: 0; color: #F5B800;">CHRONOS EXPEDITION CALENDAR</h2>
        </div>
        <div style="padding: 24px;">
          <p><strong>${owner.login}</strong> shared the calendar <strong>${calendar.title}</strong> with you as <strong>${role.toUpperCase()}</strong>.</p>
          <a href="${env.clientUrl}" style="display: inline-block; margin-top: 12px; padding: 10px 20px; background: #F5B800; color: #1C1917; font-weight: bold; text-decoration: none; border-radius: 8px;">Open Chronos</a>
        </div>
      </div>
    `;

    await sendSafeMail({
      to: toEmail,
      subject,
      text: `${owner.login} shared "${calendar.title}" with you (${role}).`,
      html,
    });
  },
};
