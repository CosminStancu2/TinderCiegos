import nodemailer from 'nodemailer';
import { config } from '../config';

export class EmailService {
  private static instance: EmailService;
  private transporter: nodemailer.Transporter;

  private constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.email?.host || 'smtp.gmail.com',
      port: config.email?.port || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: config.email?.user || process.env.EMAIL_USER,
        pass: config.email?.pass || process.env.EMAIL_PASS,
      },
    });
  }

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  public async sendEmail(to: string, subject: string, html: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: `"TinderCiegos" <${process.env.EMAIL_FROM || 'noreply@tinderciegos.com'}>`,
        to,
        subject,
        html,
      });
      console.log(`Email sent to ${to}`);
    } catch (error) {
      console.error('Email send error:', error);
      throw new Error('Failed to send email');
    }
  }

  public async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:4201'}/verify-email?token=${token}`;
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 30px; border-radius: 10px; text-align: center;">
          <h1 style="color: #2c3e50; margin-bottom: 20px;">🎉 Bienvenido a TinderCiegos!</h1>
          <p style="color: #34495e; font-size: 16px; line-height: 1.5;">
            Gracias por registrarte en nuestra plataforma de citas accesible para personas invidentes.
          </p>
          <p style="color: #34495e; font-size: 16px; line-height: 1.5;">
            Para verificar tu cuenta, haz clic en el siguiente botón:
          </p>
          <div style="margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #28a745; color: white; padding: 15px 30px; 
                      text-decoration: none; border-radius: 5px; font-weight: bold;
                      display: inline-block; cursor: pointer;">
              Verificar Cuenta
            </a>
          </div>
          <p style="color: #6c757d; font-size: 14px; margin-top: 30px;">
            Si no puedes hacer clic en el botón, copia y pega este enlace en tu navegador:<br>
            <a href="${verificationUrl}" style="color: #007bff;">${verificationUrl}</a>
          </p>
          <p style="color: #6c757d; font-size: 12px; margin-top: 20px;">
            Este enlace expirará en 24 horas. Si no solicitaste esta verificación, puedes ignorar este correo.
          </p>
        </div>
        <div style="background-color: #343a40; color: white; padding: 20px; 
                    border-radius: 0 0 10px 10px; text-align: center; font-size: 12px;">
          <p>🎤 TinderCiegos - Citas accesibles para personas invidentes</p>
          <p style="margin: 0; color: #6c757d;">
            Este correo contiene información importante para tu cuenta.
          </p>
        </div>
      </div>
    `;

    await this.sendEmail(email, 'Verifica tu cuenta de TinderCiegos', html);
  }

  public async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:4201'}/reset-password?token=${token}`;
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 30px; border-radius: 10px; text-align: center;">
          <h1 style="color: #dc3545; margin-bottom: 20px;">🔐 Restablecer Contraseña</h1>
          <p style="color: #34495e; font-size: 16px; line-height: 1.5;">
            Recibimos una solicitud para restablecer la contraseña de tu cuenta TinderCiegos.
          </p>
          <p style="color: #34495e; font-size: 16px; line-height: 1.5;">
            Para continuar, haz clic en el siguiente botón:
          </p>
          <div style="margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #dc3545; color: white; padding: 15px 30px; 
                      text-decoration: none; border-radius: 5px; font-weight: bold;
                      display: inline-block; cursor: pointer;">
              Restablecer Contraseña
            </a>
          </div>
          <p style="color: #6c757d; font-size: 14px; margin-top: 30px;">
            Si no puedes hacer clic en el botón, copia y pega este enlace en tu navegador:<br>
            <a href="${resetUrl}" style="color: #dc3545;">${resetUrl}</a>
          </p>
          <p style="color: #6c757d; font-size: 12px; margin-top: 20px;">
            Este enlace expirará en 1 hora. Si no solicitaste este restablecimiento, 
            tu cuenta permanecerá segura y puedes ignorar este correo.
          </p>
        </div>
        <div style="background-color: #343a40; color: white; padding: 20px; 
                    border-radius: 0 0 10px 10px; text-align: center; font-size: 12px;">
          <p>🎤 TinderCiegos - Citas accesibles para personas invidentes</p>
          <p style="margin: 0; color: #6c757d;">
            Por tu seguridad, nunca compartas este correo con otras personas.
          </p>
        </div>
      </div>
    `;

    await this.sendEmail(email, 'Restablecer contraseña - TinderCiegos', html);
  }

  public async sendWelcomeEmail(email: string, name: string): Promise<void> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; border-radius: 15px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 28px; margin-bottom: 10px;">🎊 ¡Bienvenido ${name}! 🎉</h1>
          <p style="font-size: 18px; margin: 0 0 20px 0;">
            Tu cuenta ha sido verificada exitosamente
          </p>
          <div style="background-color: rgba(255,255,255,0.1); padding: 20px; border-radius: 10px; margin: 20px 0;">
            <h3 style="margin: 10px 0;">🎤 TinderCiegos está listo para ti</h3>
            <p style="margin: 10px 0; line-height: 1.6;">
              Ya puedes comenzar a conocer personas compatibles mediante nuestra interfaz de voz
              diseñada especialmente para personas invidentes.
            </p>
            <div style="margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:4201'}/dashboard" 
                 style="background-color: white; color: #764ba2; padding: 15px 40px; 
                        text-decoration: none; border-radius: 25px; font-weight: bold;
                        display: inline-block; cursor: pointer; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">
                Comenzar Ahora
              </a>
            </div>
          </div>
          <p style="font-size: 14px; opacity: 0.8; margin: 0;">
            Accesibilidad total para una experiencia inclusiva.
          </p>
        </div>
        <div style="background-color: #343a40; color: white; padding: 20px; 
                    border-radius: 0 0 15px 15px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">🎤 TinderCiegos - Citas accesibles para personas invidentes</p>
          <p style="margin: 5px 0; color: #6c757d;">
            Si tienes preguntas, estamos aquí para ayudarte.
          </p>
        </div>
      </div>
    `;

    await this.sendEmail(email, '¡Bienvenido a TinderCiegos! 🎊', html);
  }
}