/**
 * Unsubscribe API Endpoint
 * 
 * Handles unsubscription via token and hard deletes from Firestore
 */

const { loadFirebaseCredentials } = require('../../shared/src/config/parameterStore');
const { initializeFirestore, getSubscriptionByToken, deleteSubscription } = require('../../shared/src/repositories/subscriptionRepository');
const { validateUnsubscribeToken } = require('../../shared/src/utils/validation');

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

/**
 * Generate HTML page for unsubscribe confirmation
 */
function generateUnsubscribeSuccessPage(email) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Unsubscribed - WeatherWise</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 16px;
            padding: 48px 32px;
            max-width: 500px;
            width: 100%;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            text-align: center;
        }
        .icon {
            font-size: 64px;
            margin-bottom: 24px;
        }
        h1 {
            color: #1e293b;
            font-size: 28px;
            margin-bottom: 16px;
        }
        p {
            color: #64748b;
            font-size: 16px;
            line-height: 1.6;
            margin-bottom: 24px;
        }
        .email {
            background: #f1f5f9;
            padding: 12px 16px;
            border-radius: 8px;
            color: #475569;
            font-family: 'Courier New', monospace;
            font-size: 14px;
            margin-bottom: 32px;
        }
        .btn {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            padding: 14px 32px;
            border-radius: 8px;
            font-weight: 600;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 16px rgba(102, 126, 234, 0.4);
        }
        .footer {
            margin-top: 32px;
            padding-top: 24px;
            border-top: 1px solid #e2e8f0;
            color: #94a3b8;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">👋</div>
        <h1>You've been unsubscribed</h1>
        <p>We're sorry to see you go! You will no longer receive weather commute forecasts.</p>
        <div class="email">${email}</div>
        <p>Changed your mind? You can always subscribe again from our homepage.</p>
        <a href="/" class="btn">Return to Homepage</a>
        <div class="footer">
            Thank you for using WeatherWise
        </div>
    </div>
</body>
</html>
    `.trim();
}

/**
 * Generate HTML page for unsubscribe errors
 */
function generateErrorPage(message) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Error - WeatherWise</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 16px;
            padding: 48px 32px;
            max-width: 500px;
            width: 100%;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            text-align: center;
        }
        .icon {
            font-size: 64px;
            margin-bottom: 24px;
        }
        h1 {
            color: #1e293b;
            font-size: 28px;
            margin-bottom: 16px;
        }
        p {
            color: #64748b;
            font-size: 16px;
            line-height: 1.6;
            margin-bottom: 24px;
        }
        .btn {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            padding: 14px 32px;
            border-radius: 8px;
            font-weight: 600;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 16px rgba(102, 126, 234, 0.4);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">❌</div>
        <h1>Something went wrong</h1>
        <p>${message}</p>
        <a href="/" class="btn">Return to Homepage</a>
    </div>
</body>
</html>
    `.trim();
}

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'GET') {
        res.setHeader('Content-Type', 'text/html');
        return res.status(405).send(generateErrorPage('Method not allowed'));
    }

    try {
        // Extract token from query parameters
        const { token } = req.query;

        console.log('📥 Unsubscribe request received');

        // Validate token format
        const tokenValidation = validateUnsubscribeToken(token);
        if (!tokenValidation.valid) {
            console.warn('⚠️ Invalid unsubscribe token format');
            res.setHeader('Content-Type', 'text/html');
            return res.status(400).send(
                generateErrorPage('Invalid or expired unsubscribe link. If you\'re trying to unsubscribe, please use the link from your most recent email.')
            );
        }

        // Initialize Firestore
        await ensureFirestoreInitialized();

        // Find subscription by token
        const subscription = await getSubscriptionByToken(token);

        if (!subscription) {
            console.log('ℹ️ No subscription found for token (already unsubscribed)');
            res.setHeader('Content-Type', 'text/html');
            return res.status(200).send(
                generateErrorPage('This email is already unsubscribed or the link has expired.')
            );
        }

        // Hard delete subscription from Firestore
        const deleted = await deleteSubscription(subscription.email);

        if (!deleted) {
            console.error('❌ Failed to delete subscription');
            res.setHeader('Content-Type', 'text/html');
            return res.status(500).send(
                generateErrorPage('We encountered an error while processing your request. Please try again later.')
            );
        }

        console.log(`✅ Successfully unsubscribed: ${subscription.email}`);

        // Return success page
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(generateUnsubscribeSuccessPage(subscription.email));

    } catch (error) {
        console.error('❌ Error in unsubscribe API:', error);
        
        res.setHeader('Content-Type', 'text/html');
        return res.status(500).send(
            generateErrorPage('An unexpected error occurred. Please try again later or contact support.')
        );
    }
};


