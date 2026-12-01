import nodemailer from 'nodemailer';
import env from './env.js';

let transporter = null;

export function getMailerTransporter() {
  if (transporter) return transporter;

  const transportConfig = {
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
  };

  if (env.smtp.user && env.smtp.pass) {
    transportConfig.auth = {
      user: env.smtp.user,
      pass: env.smtp.pass,
    };
  }

  transporter = nodemailer.createTransport(transportConfig);
  return transporter;
}
