import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    const user = config.get<string>('SMTP_USER');
    this.from =
      config.get('MAIL_FROM') || 'MediCare Clinic <no-reply@clinic.local>';
    this.transport = host
      ? createTransport({
          host,
          port: Number(config.get('SMTP_PORT') ?? 587),
          auth: user ? { user, pass: config.get('SMTP_PASSWORD') } : undefined,
          connectionTimeout: 5000,
          greetingTimeout: 5000,
          socketTimeout: 10000,
        })
      : null;
  }

  /** Returns false when SMTP is not configured; throws when sending fails. */
  async send(to: string, subject: string, text: string): Promise<boolean> {
    if (!this.transport) {
      this.logger.log(`SMTP_HOST not set, email not sent: "${subject}"`);
      return false;
    }
    await this.transport.sendMail({ from: this.from, to, subject, text });
    return true;
  }
}
