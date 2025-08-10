
'use server';

import sgMail from '@sendgrid/mail';

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
} else {
  console.warn('SENDGRID_API_KEY environment variable not set. Email sending will be disabled.');
}

interface EmailParams {
    to: string;
    subject: string;
    body: string; // HTML content
    hoaName: string;
    ctaUrl?: string;
}

function generateEmailHtml({ hoaName, body, ctaUrl }: { hoaName: string, body: string, ctaUrl?: string }): string {
    // SECURITY: The `body` is inserted directly into the HTML.
    // In a production app, this should be sanitized to prevent XSS attacks.
    // Use a library like DOMPurify on the client before sending, or a similar library on the server.
    const sanitizedBody = body; // Replace with actual sanitization

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            .email-container { font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
            .header { background-color: #f4f4f4; padding: 20px; text-align: center; }
            .header h1 { margin: 0; color: #333; }
            .content { padding: 30px; line-height: 1.6; color: #555; }
            .cta-button { display: inline-block; background-color: #007bff; color: #ffffff; padding: 12px 25px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 12px; color: #888; }
        </style>
    </head>
    <body>
        <div class="email-container">
            <div class="header"><h1>${hoaName}</h1></div>
            <div class="content">
                ${sanitizedBody}
                ${ctaUrl ? `<a href="${ctaUrl}" class="cta-button">View Online</a>` : ''}
            </div>
            <div class="footer"><p>&copy; ${new Date().getFullYear()} ${hoaName}. All rights reserved.</p></div>
        </div>
    </body>
    </html>
    `;
}

export async function sendEmail(params: EmailParams) {
    if (!process.env.SENDGRID_API_KEY || !process.env.FROM_EMAIL) {
        console.log('Email sending is disabled. Would have sent:', params);
        // Return a success-like object so the calling flow doesn't fail in dev
        return { success: true, message: 'Email sending disabled, logged to console.' };
    }
    
    const html = generateEmailHtml({
        hoaName: params.hoaName,
        body: params.body,
        ctaUrl: params.ctaUrl
    });

    const msg = {
        to: params.to,
        from: process.env.FROM_EMAIL,
        subject: params.subject,
        html: html,
    };

    try {
        await sgMail.send(msg);
        return { success: true };
    } catch (error) {
        console.error('SendGrid Error:', error);
        // It's good practice to check if the error object has response data
        if ((error as any).response) {
            console.error((error as any).response.body)
        }
        throw new Error('Failed to send email via SendGrid.');
    }
}
