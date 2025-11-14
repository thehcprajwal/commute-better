/**
 * Environment Configuration Manager
 * 
 * Unified configuration management for both backend and serverless environments
 * Supports local development, AWS Lambda, and Vercel deployments
 */

const fs = require('fs');
const path = require('path');

/**
 * Environment detection
 */
function getEnvironment() {
    if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
        return 'lambda';
    }
    if (process.env.VERCEL) {
        return 'vercel';
    }
    if (process.env.NODE_ENV === 'development' || process.env.USE_LOCAL_ENV) {
        return 'local';
    }
    return 'production';
}

/**
 * Load local environment variables from .env file
 */
function loadLocalEnv() {
    const envPath = path.join(process.cwd(), '.env');
    const exampleEnvPath = path.join(process.cwd(), 'config', '.env.example');
    
    try {
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf8');
            const lines = envContent.split('\n');
            
            lines.forEach(line => {
                const [key, ...valueParts] = line.split('=');
                if (key && valueParts.length > 0) {
                    const value = valueParts.join('=').trim();
                    if (!process.env[key]) {
                        process.env[key] = value;
                    }
                }
            });
            
            console.log('✅ Local environment variables loaded');
            return true;
        } else if (fs.existsSync(exampleEnvPath)) {
            console.log('⚠️ No .env file found. Please copy config/.env.example to .env and configure your settings.');
            return false;
        }
    } catch (error) {
        console.error('❌ Error loading local environment:', error.message);
        return false;
    }
    
    return false;
}

/**
 * Get configuration based on environment
 */
async function getConfig() {
    const env = getEnvironment();
    
    console.log(`🌍 Environment detected: ${env}`);
    
    switch (env) {
        case 'local':
            loadLocalEnv();
            return {
                environment: env,
                config: {
                    SenderEmail: process.env.SENDER_EMAIL || 'noreply@commutebetter.com',
                    AppName: 'Commute Better',
                    BaseUrl: process.env.BASE_URL || 'http://localhost:3000',
                    TimeZone: process.env.TIMEZONE || 'UTC'
                },
                secrets: {
                    GoogleWeatherAPIKey: process.env.GOOGLE_WEATHER_API_KEY,
                    SendGridAPIKey: process.env.SENDGRID_API_KEY,
                    GmailAPIClientSecret: process.env.GMAIL_API_CLIENT_SECRET,
                    FirebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT
                }
            };
            
        case 'lambda':
            // Use AWS Parameter Store (existing implementation)
            const { loadConfiguration } = require('./parameterStore');
            return await loadConfiguration();
            
        case 'vercel':
            return {
                environment: env,
                config: {
                    SenderEmail: process.env.SENDER_EMAIL || 'noreply@commutebetter.com',
                    AppName: 'Commute Better',
                    BaseUrl: process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://commutebetter.com',
                    TimeZone: process.env.TIMEZONE || 'UTC'
                },
                secrets: {
                    GoogleWeatherAPIKey: process.env.GOOGLE_WEATHER_API_KEY,
                    SendGridAPIKey: process.env.SENDGRID_API_KEY,
                    GmailAPIClientSecret: process.env.GMAIL_API_CLIENT_SECRET,
                    FirebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT
                }
            };
            
        default:
            throw new Error(`Unsupported environment: ${env}`);
    }
}

/**
 * Validate required configuration
 */
function validateConfig(config, secrets) {
    const required = {
        config: ['SenderEmail', 'AppName'],
        secrets: ['GoogleWeatherAPIKey', 'SendGridAPIKey']
    };
    
    const missing = [];
    
    required.config.forEach(key => {
        if (!config[key]) {
            missing.push(`config.${key}`);
        }
    });
    
    required.secrets.forEach(key => {
        if (!secrets[key]) {
            missing.push(`secrets.${key}`);
        }
    });
    
    if (missing.length > 0) {
        throw new Error(`Missing required configuration: ${missing.join(', ')}`);
    }
    
    return true;
}

module.exports = {
    getEnvironment,
    getConfig,
    validateConfig,
    loadLocalEnv
};
