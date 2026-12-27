import nodemailer from "nodemailer";
import dotenv from 'dotenv'

dotenv.config()

const from = process.env.EMAIL_USER

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
});


export async function sendOtpEmailSignup(to: string, code: string) {
  await transporter.sendMail({
    from,
    to,
    subject: "Your sign-up verification code",
    text: `Your sign-up OTP is ${code}. It expires in 10 minutes.`,
    html: `
      <h2>Your sign-up code</h2>
      <h1>${code}</h1>
      <p>This code expires in 10 minutes.</p>
    `,
  });
}

export async function sendOtpEmailReset(to: string, code: string) {
  await transporter.sendMail({
    from,
    to,
    subject: "Your password reset code",
    text: `Your password reset OTP is ${code}. It expires in 10 minutes.`,
    html: `
      <h2>Reset your password</h2>
      <h1>${code}</h1>
      <p>This code expires in 10 minutes.</p>
    `,
  });
}
