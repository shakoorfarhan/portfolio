// src/lib/email.ts
import nodemailer from "nodemailer";

export async function sendEmail(to: string, subject: string, html: string) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,   // e.g. smtp.gmail.com
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false, // true for port 465, false for others
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: `"JobPilot" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  });
}
