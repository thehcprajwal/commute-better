/**
 * Unified Subscribe API Endpoint
 * 
 * Handles subscription creation and sends welcome email with first forecast
 */

const { getConfig } = require('../../shared/src/config/environment');
const { loadFirebaseCredentials } = require('../../shared/src/config/parameterStore');
const { initializeFirestore, createSubscription, getSubscriptionByEmail } = require('../../shared/src/repositories/subscriptionRepository');
const { validateSubscriptionData } = require('../../shared/src/utils/validation');
const { getHourlyForecast, processMorningWeather } = require('../../shared/src/services/weatherService');
const { sendEmail } = require('../../shared/src/services/emailService');
const { getCommuteAdvice } = require('../../shared/src/utils/commuteLogic');
const { generateMorningEmail } = require('../../shared/src/templates/morningEmailTemplate');
const { createLogger } = require('../../shared/src/utils/logger');
const { ValidationError, ExternalServiceError, asyncHandler } = require('../../shared/src/utils/errorHandler');

// Cache Firestore initialization
let isFirestoreInitialized = false;

/**
 * Initialize Firestore if not already initialized
 */
async function ensureFirestoreInitialized() {
    if (!isFirestoreInitialized) {
        const firebaseCredentials = await loadFirebaseCredentials();
        if (!firebaseCredentials) {
            throw new Error('Firebase credentials not found. Please configure Firebase service account.');
        }
        initializeFirestore(firebaseCredentials);
        isFirestoreInitialized = true;
    }
}

module.exports = asyncHandler(async (req, res) => {
    const logger = createLogger({ 
        endpoint: 'subscribe',
        requestId: req.headers['x-request-id'] || Date.now().toString()
    });
    
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        throw new ValidationError('Method not allowed');
    }

    logger.info('Subscribe request received', { email: req.body?.email });

    // Validate input data
    const validation = validateSubscriptionData(req.body);
    if (!validation.valid) {
        throw new ValidationError('Validation failed', validation.errors);
    }

    const { email, home, work, homeCoordinates, workCoordinates, departureTime, transportMode } = validation.sanitized;

    // Initialize Firestore
    await ensureFirestoreInitialized();

    // Check if already subscribed
    const existingSubscription = await getSubscriptionByEmail(email);
    const isNewSubscription = !existingSubscription;

    // Create/update subscription in Firestore
    const subscription = await createSubscription(email, home, work, departureTime, transportMode);
    logger.info('Subscription processed', { 
        email, 
        isNewSubscription,
        action: isNewSubscription ? 'created' : 'updated'
    });

    // Generate welcome email with first forecast preview
    try {
        // Load configuration for weather and email
        const { config, secrets } = await getConfig();
        const googleWeatherAPIKey = secrets.GoogleWeatherAPIKey;
        const senderEmail = config.SenderEmail || 'noreply@commutebetter.com';
        const sendGridApiKey = secrets.SendGridAPIKey;
        const gmailClientSecret = secrets.GmailAPIClientSecret;

        // Fetch weather for home coordinates (morning commute preview)
        const hourlyWeatherData = await getHourlyForecast(
            homeCoordinates.latitude,
            homeCoordinates.longitude,
            googleWeatherAPIKey,
            3 // Next 3 hours
        );

        // Process weather data
        const processedWeatherData = processMorningWeather(
            hourlyWeatherData,
            3,
            homeCoordinates.latitude,
            homeCoordinates.longitude
        );

        // Get commute advice
        const commuteAdvice = getCommuteAdvice(processedWeatherData, config);

        // Generate welcome email with forecast preview
        const emailContent = generateMorningEmail(commuteAdvice, processedWeatherData);
        
        // Customize subject for welcome email
        const welcomeSubject = isNewSubscription 
            ? `🎉 Welcome to Commute Better! Here's your first forecast`
            : `✅ Subscription Updated - Here's your latest forecast`;

        // Add welcome message to email
        const welcomePrefix = isNewSubscription
            ? `<div style="background-color: #f0f9ff; border-left: 4px solid #3b82f6; padding: 16px; margin-bottom: 20px;">
                <h2 style="margin: 0 0 8px 0; color: #1e40af;">Welcome to Commute Better! 🌤️</h2>
                <p style="margin: 0; color: #1e40af;">You're all set! We'll send you smart commute forecasts every morning at 6:00 AM and afternoon at 2:00 PM.</p>
                <p style="margin: 8px 0 0 0; color: #1e40af; font-size: 14px;">Here's a preview of what your morning forecast looks like:</p>
               </div>`
            : `<div style="background-color: #f0fdf4; border-left: 4px solid #10b981; padding: 16px; margin-bottom: 20px;">
                <h2 style="margin: 0 0 8px 0; color: #047857;">Subscription Updated ✅</h2>
                <p style="margin: 0; color: #047857;">Your coordinates have been updated. Here's your latest forecast:</p>
               </div>`;

        const welcomeHtmlContent = emailContent.htmlContent.replace(
            '<body>',
            `<body>${welcomePrefix}`
        );

        // Send welcome email
        const emailResult = await sendEmail(
            email,
            senderEmail,
            welcomeSubject,
            welcomeHtmlContent,
            emailContent.textContent,
            sendGridApiKey,
            gmailClientSecret
        );

        logger.emailLog('welcome', email, emailResult.success, emailResult.provider);

        return res.status(200).json({
            success: true,
            message: isNewSubscription 
                ? 'Subscription successful! Welcome email sent with your first forecast.'
                : 'Subscription updated! Confirmation email sent.',
            data: {
                email: subscription.email,
                subscriptionType: subscription.subscriptionType,
                morningTime: subscription.preferences.morningTime,
                afternoonTime: subscription.preferences.afternoonTime,
                emailSent: emailResult.success,
                emailProvider: emailResult.provider
            }
        });

    } catch (emailError) {
        // Subscription created but email failed - still return success
        logger.warn('Subscription created but welcome email failed', emailError, { email });
        
        return res.status(200).json({
            success: true,
            message: 'Subscription successful! You\'ll receive your first forecast at the scheduled time.',
            warning: 'Welcome email could not be sent, but you are subscribed.',
            data: {
                email: subscription.email,
                subscriptionType: subscription.subscriptionType,
                morningTime: subscription.preferences.morningTime,
                afternoonTime: subscription.preferences.afternoonTime,
                emailSent: false
            }
        });
    }
});


