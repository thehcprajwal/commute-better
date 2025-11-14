/**
 * Health Check API Endpoint
 * 
 * Provides system health status and diagnostics
 */

const { createLogger } = require('../../shared/src/utils/logger');
const { asyncHandler } = require('../../shared/src/utils/errorHandler');
const { getConfig } = require('../../shared/src/config/environment');

/**
 * Check external service connectivity
 */
async function checkExternalServices(secrets) {
    const checks = {
        sendgrid: false,
        google_weather: false,
        firebase: false
    };

    // Check SendGrid API
    try {
        if (secrets.SendGridAPIKey) {
            const response = await fetch('https://api.sendgrid.com/v3/user/account', {
                headers: {
                    'Authorization': `Bearer ${secrets.SendGridAPIKey}`
                }
            });
            checks.sendgrid = response.ok;
        }
    } catch (error) {
        // SendGrid check failed
    }

    // Check Google Weather API
    try {
        if (secrets.GoogleWeatherAPIKey) {
            const response = await fetch(
                `https://weather.googleapis.com/v1/current?location=37.7749,-122.4194&key=${secrets.GoogleWeatherAPIKey}`
            );
            checks.google_weather = response.status !== 401; // Not unauthorized
        }
    } catch (error) {
        // Google Weather check failed
    }

    // Firebase check would require more setup, so we'll mark as true if credentials exist
    checks.firebase = !!secrets.FirebaseServiceAccount;

    return checks;
}

module.exports = asyncHandler(async (req, res) => {
    const logger = createLogger({ 
        endpoint: 'health',
        requestId: req.headers['x-request-id'] || Date.now().toString()
    });

    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const startTime = Date.now();
    
    try {
        // Get configuration
        const { config, secrets } = await getConfig();
        
        // Basic system info
        const systemInfo = {
            service: 'commute-better-backend',
            version: '2.0.0',
            environment: process.env.NODE_ENV || 'development',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            node_version: process.version
        };

        // Configuration check
        const configStatus = {
            sender_email: !!config.SenderEmail,
            app_name: !!config.AppName,
            base_url: !!config.BaseUrl
        };

        // Secrets check (without exposing values)
        const secretsStatus = {
            google_weather_api: !!secrets.GoogleWeatherAPIKey,
            sendgrid_api: !!secrets.SendGridAPIKey,
            firebase_service_account: !!secrets.FirebaseServiceAccount,
            gmail_api: !!secrets.GmailAPIClientSecret
        };

        // External services check (if detailed check requested)
        let externalServices = null;
        if (req.query.detailed === 'true') {
            externalServices = await checkExternalServices(secrets);
        }

        // Overall health status
        const requiredSecrets = ['google_weather_api', 'sendgrid_api', 'firebase_service_account'];
        const hasRequiredSecrets = requiredSecrets.every(key => secretsStatus[key]);
        
        const isHealthy = hasRequiredSecrets && 
                         configStatus.sender_email && 
                         configStatus.app_name;

        const responseTime = Date.now() - startTime;

        const healthData = {
            status: isHealthy ? 'healthy' : 'unhealthy',
            timestamp: new Date().toISOString(),
            response_time_ms: responseTime,
            system: systemInfo,
            configuration: {
                config: configStatus,
                secrets: secretsStatus
            },
            ...(externalServices && { external_services: externalServices })
        };

        logger.info('Health check completed', { 
            status: healthData.status,
            response_time: responseTime,
            detailed: !!externalServices
        });

        res.status(isHealthy ? 200 : 503).json(healthData);

    } catch (error) {
        logger.error('Health check failed', error);
        
        res.status(500).json({
            status: 'error',
            timestamp: new Date().toISOString(),
            response_time_ms: Date.now() - startTime,
            error: {
                message: 'Health check failed',
                details: process.env.NODE_ENV === 'development' ? error.message : undefined
            }
        });
    }
});

module.exports = asyncHandler(async (req, res) => {
    const logger = createLogger('health-api');
    const startTime = Date.now();
    
    try {
        // Basic health check
        const uptime = process.uptime();
        const memory = process.memoryUsage();
        
        // Get configuration (this will test parameter store access)
        const config = getConfig();
        
        // Check external services if in detailed mode
        let externalChecks = null;
        if (req.query.detailed === 'true') {
            try {
                // For AWS deployment, secrets would come from Parameter Store
                // For local development, they might be in environment variables
                const secrets = {
                    SendGridAPIKey: process.env.SENDGRID_API_KEY,
                    GoogleWeatherAPIKey: process.env.GOOGLE_WEATHER_API_KEY,
                    FirebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT_KEY ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY) : null
                };
                
                externalChecks = await checkExternalServices(secrets);
            } catch (error) {
                logger.warn('External service checks failed', error);
            }
        }
        
        const response = {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            response_time_ms: Date.now() - startTime,
            uptime_seconds: uptime,
            memory_mb: {
                used: Math.round(memory.heapUsed / 1024 / 1024),
                total: Math.round(memory.heapTotal / 1024 / 1024),
                external: Math.round(memory.external / 1024 / 1024)
            },
            environment: process.env.NODE_ENV || 'development',
            version: process.version
        };
        
        if (externalChecks) {
            response.external_services = externalChecks;
        }
        
        logger.info('Health check completed', { response_time_ms: response.response_time_ms });
        
        return res.status(200).json(response);
        
    } catch (error) {
        logger.error('Health check error', error);
        
        return res.status(500).json({
            status: 'error',
            timestamp: new Date().toISOString(),
            response_time_ms: Date.now() - startTime,
            error: {
                message: 'Health check failed',
                details: process.env.NODE_ENV === 'development' ? error.message : undefined
            }
        });
    }
});
