/**
 * Email Service Module
 * 
 * Handles email delivery via SendGrid (primary) and Gmail API (fallback)
 */

const sgMail = require("@sendgrid/mail");
const { google } = require("googleapis");

/**
 * Send email via SendGrid
 * @param {string} recipientEmail - Recipient email address
 * @param {string} senderEmail - Sender email address
 * @param {string} subject - Email subject
 * @param {string} htmlContent - HTML email content
 * @param {string} textContent - Plain text email content
 * @param {string} apiKey - SendGrid API key
 * @returns {Promise<Object>} Result object with success status and provider
 */
async function sendViaSendGrid(recipientEmail, senderEmail, subject, htmlContent, textContent, apiKey) {
    try {
        sgMail.setApiKey(apiKey);
        const msg = {
            to: recipientEmail,
            from: senderEmail,
            subject: subject,
            html: htmlContent,
            text: textContent || htmlContent.replace(/<[^>]*>/g, ''), // Strip HTML if no text version
        };
        await sgMail.send(msg);
        console.log('✅ Email sent successfully via SendGrid');
        return { success: true, provider: 'SendGrid' };
    } catch (error) {
        console.error('❌ Error sending email via SendGrid:', error);
        throw error;
    }
}

/**
 * Send email via Gmail API
 * @param {string} recipientEmail - Recipient email address
 * @param {string} senderEmail - Sender email address
 * @param {string} subject - Email subject
 * @param {string} htmlContent - HTML email content
 * @param {Object} gmailClientSecret - Gmail OAuth2 credentials
 * @returns {Promise<Object>} Result object with success status and provider
 */
async function sendViaGmail(recipientEmail, senderEmail, subject, htmlContent, gmailClientSecret) {
    try {
        const { client_id, client_secret, refresh_token } = gmailClientSecret;
        
        if (!client_id || !client_secret || !refresh_token) {
            throw new Error('Missing Gmail API credentials');
        }

        const oAuth2Client = new google.auth.OAuth2(client_id, client_secret);
        oAuth2Client.setCredentials({ refresh_token: refresh_token });

        const accessToken = await oAuth2Client.getAccessToken();
        oAuth2Client.setCredentials({ access_token: accessToken.token });

        const gmail = google.gmail({ version: 'v1', auth: oAuth2Client });

        const emailContent = [
            `From: ${senderEmail}`,
            `To: ${recipientEmail}`,
            `Subject: ${subject}`,
            `Content-Type: text/html; charset=utf-8`,
            '',
            htmlContent,
        ].join('\n');

        const encodedEmail = Buffer.from(emailContent).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

        await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: encodedEmail,
            },
        });
        
        console.log('✅ Email sent successfully via Gmail API');
        return { success: true, provider: 'Gmail' };
    } catch (error) {
        console.error('❌ Error sending email via Gmail API:', error);
        throw error;
    }
}

/**
 * Send email with automatic fallback
 * @param {string} recipientEmail - Recipient email address
 * @param {string} senderEmail - Sender email address
 * @param {string} subject - Email subject
 * @param {string} htmlContent - HTML email content
 * @param {string} textContent - Plain text email content
 * @param {string} sendGridApiKey - SendGrid API key (optional)
 * @param {Object} gmailClientSecret - Gmail OAuth2 credentials (optional)
 * @returns {Promise<Object>} Result object with success status and provider
 */
async function sendEmail(recipientEmail, senderEmail, subject, htmlContent, textContent, sendGridApiKey, gmailClientSecret) {
    // Validate required parameters
    if (!recipientEmail || !senderEmail || !subject || !htmlContent) {
        console.error('❌ Missing required email parameters');
        return { success: false, provider: 'None', error: 'Missing required parameters' };
    }

    // Try SendGrid as primary provider
    if (sendGridApiKey) {
        try {
            return await sendViaSendGrid(recipientEmail, senderEmail, subject, htmlContent, textContent, sendGridApiKey);
        } catch (error) {
            console.error('⚠️  SendGrid failed, attempting Gmail fallback...');
        }
    }

    // Fallback to Gmail API if SendGrid fails or not configured
    if (gmailClientSecret) {
        try {
            return await sendViaGmail(recipientEmail, senderEmail, subject, htmlContent, gmailClientSecret);
        } catch (error) {
            console.error('❌ Gmail API also failed');
            return { success: false, provider: 'Gmail', error: error.message };
        }
    }

    return { success: false, provider: 'None', error: 'No email provider configured' };
}

module.exports = {
    sendEmail,
    sendViaSendGrid,
    sendViaGmail
};

