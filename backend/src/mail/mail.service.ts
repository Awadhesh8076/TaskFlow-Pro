import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

@Injectable()
export class MailService {
  private transporter!: nodemailer.Transporter;
  private readonly logger = new Logger(MailService.name);
  private isTestAccount = false;

  constructor() {
    this.initializeTransporter();
  }

  private async initializeTransporter() {
    const hasSmtpConfig =
      process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS;

    if (hasSmtpConfig) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      this.logger.log('MailService: Custom SMTP Transporter initialized successfully');
    } else {
      // Create Ethereal test account in background for portfolio elegance
      this.isTestAccount = true;
      this.logger.log('MailService: No custom SMTP config found. Setting up Ethereal/Console logging fallback...');
      
      try {
        const testAccount = await nodemailer.createTestAccount();
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        });
        this.logger.log(`MailService: Mock Ethereal SMTP active (user: ${testAccount.user})`);
      } catch (err) {
        this.logger.warn('MailService: Failed to setup Ethereal email fallback, console logs only.');
      }
    }
  }

  async sendVerificationEmail(email: string, name: string, token: string) {
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const verifyUrl = `${appUrl}/index.html?flow=verify&token=${token}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #6366f1; text-align: center;">Welcome to TaskFlow Pro!</h2>
        <p>Hello ${name},</p>
        <p>Thank you for registering. Please click the button below to verify your email address and activate your account:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verifyUrl}" target="_blank" style="background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Verify Email Address</a>
        </div>
        <p>Or use this token directly in the verification form:</p>
        <div style="background-color: #f1f5f9; padding: 12px; border-radius: 4px; font-family: monospace; text-align: center; font-size: 16px; font-weight: bold; letter-spacing: 2px; color: #334155;">
          ${token}
        </div>
        <p style="margin-top: 30px; font-size: 12px; color: #64748b;">If you did not create an account, no further action is required.</p>
      </div>
    `;

    // 1. ALWAYS LOG TO CONSOLE (super helpful for portfolio reviewers)
    console.log('\n============================================================');
    console.log('📬  [TASKFLOW PRO - OUTGOING EMAIL: EMAIL VERIFICATION]');
    console.log(`To: ${name} (${email})`);
    console.log(`Verification Token: ${token}`);
    console.log(`Verification URL: ${verifyUrl}`);
    console.log('============================================================\n');

    // 2. Send via transporter
    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail({
          from: '"TaskFlow Pro Support" <no-reply@taskflowpro.com>',
          to: email,
          subject: 'Verify Your Email - TaskFlow Pro',
          html: htmlContent,
        });

        if (this.isTestAccount) {
          console.log(`💡  Mock Ethereal Email sent! View receipt: ${nodemailer.getTestMessageUrl(info)}\n`);
        }
      } catch (err) {
        this.logger.error('Failed to send verification email through SMTP', err.message);
      }
    }
  }

  async sendPasswordResetEmail(email: string, name: string, token: string) {
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const resetUrl = `${appUrl}/index.html?flow=reset&token=${token}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #ef4444; text-align: center;">Reset Your Password</h2>
        <p>Hello ${name},</p>
        <p>You requested to reset your password. Please click the button below to set a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" target="_blank" style="background-color: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Reset Password</a>
        </div>
        <p>Or use this token directly in the reset form:</p>
        <div style="background-color: #f1f5f9; padding: 12px; border-radius: 4px; font-family: monospace; text-align: center; font-size: 16px; font-weight: bold; letter-spacing: 2px; color: #334155;">
          ${token}
        </div>
        <p style="margin-top: 30px; font-size: 12px; color: #64748b;">This reset token will expire shortly. If you did not make this request, you can ignore this email.</p>
      </div>
    `;

    // 1. ALWAYS LOG TO CONSOLE
    console.log('\n============================================================');
    console.log('📬  [TASKFLOW PRO - OUTGOING EMAIL: PASSWORD RESET]');
    console.log(`To: ${name} (${email})`);
    console.log(`Reset Token: ${token}`);
    console.log(`Reset URL: ${resetUrl}`);
    console.log('============================================================\n');

    // 2. Send via transporter
    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail({
          from: '"TaskFlow Pro Support" <no-reply@taskflowpro.com>',
          to: email,
          subject: 'Reset Password - TaskFlow Pro',
          html: htmlContent,
        });

        if (this.isTestAccount) {
          console.log(`💡  Mock Ethereal Email sent! View receipt: ${nodemailer.getTestMessageUrl(info)}\n`);
        }
      } catch (err) {
        this.logger.error('Failed to send password reset email through SMTP', err.message);
      }
    }
  }
}
