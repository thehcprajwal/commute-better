/**
 * AWS Systems Manager Parameter Store Configuration Module
 * 
 * Handles fetching configuration and secrets from AWS Parameter Store
 * with fallback to local environment for testing
 */

const { SSMClient, GetParametersCommand } = require("@aws-sdk/client-ssm");
const fs = require('fs');
const path = require('path');

// Initialize mock Parameter Store for SAM local testing
if (process.env.AWS_SAM_LOCAL === 'true') {
    console.log('🚀 SAM Local detected - initializing Parameter Store mock');
    
    let localConfig = {};
    const possiblePaths = [
        path.join(__dirname, '../../local-env.json'),
        path.join(process.cwd(), 'local-env.json'),
        path.join('/var/task', '../../local-env.json'),
        path.join('/var/task', 'local-env.json')
    ];
    
    for (const envPath of possiblePaths) {
        try {
            if (fs.existsSync(envPath)) {
                localConfig = JSON.parse(fs.readFileSync(envPath, 'utf8'));
                console.log('✅ Loaded configuration from:', envPath);
                break;
            }
        } catch (error) {
            console.warn('⚠️  Failed to load config from', envPath, ':', error.message);
        }
    }
    
    if (Object.keys(localConfig).length === 0) {
        console.log('📝 Using default configuration values');
        localConfig = {
            USER_LOCATION: '{"latitude": 34.0522, "longitude": -118.2437, "timezone": "America/Los_Angeles"}',
            MORNING_RAIN_THRESHOLDS: '{"safe": 20, "caution": 49, "avoid": 50}',
            AFTERNOON_ALERT_THRESHOLD: '30',
            WIND_OVERRIDE_THRESHOLD: '35',
            BIKE_MAX_PRECIPITATION: '30',
            BIKE_MAX_WIND: '25',
            BIKE_MIN_TEMP: '5',
            BIKE_MAX_TEMP: '35',
            RECIPIENT_EMAIL: 'test@example.com',
            SENDER_EMAIL: 'noreply@example.com',
            GOOGLE_WEATHER_API_KEY: 'mock-weather-api-key',
            SENDGRID_API_KEY: 'mock-sendgrid-api-key',
            GMAIL_CLIENT_SECRET: '{"client_id": "mock", "client_secret": "mock", "refresh_token": "mock"}'
        };
    }
    
    const parameterMap = {
        '/WeatherAdvisor/Config/UserLocation': localConfig.USER_LOCATION,
        '/WeatherAdvisor/Config/MorningRainThresholds': localConfig.MORNING_RAIN_THRESHOLDS,
        '/WeatherAdvisor/Config/AfternoonAlertThreshold': localConfig.AFTERNOON_ALERT_THRESHOLD,
        '/WeatherAdvisor/Config/WindOverrideThreshold': localConfig.WIND_OVERRIDE_THRESHOLD,
        '/WeatherAdvisor/Config/BikeMaxPrecipitation': localConfig.BIKE_MAX_PRECIPITATION,
        '/WeatherAdvisor/Config/BikeMaxWind': localConfig.BIKE_MAX_WIND,
        '/WeatherAdvisor/Config/BikeMinTemp': localConfig.BIKE_MIN_TEMP,
        '/WeatherAdvisor/Config/BikeMaxTemp': localConfig.BIKE_MAX_TEMP,
        '/WeatherAdvisor/Config/RecipientEmail': localConfig.RECIPIENT_EMAIL,
        '/WeatherAdvisor/Config/SenderEmail': localConfig.SENDER_EMAIL,
        '/WeatherAdvisor/Secrets/GoogleWeatherAPIKey': localConfig.GOOGLE_WEATHER_API_KEY,
        '/WeatherAdvisor/Secrets/SendGridAPIKey': localConfig.SENDGRID_API_KEY,
        '/WeatherAdvisor/Secrets/GmailAPIClientSecret': localConfig.GMAIL_CLIENT_SECRET
    };
    
    function MockSSMClient(config) {
        console.log('🔧 MockSSMClient initialized for SAM Local');
        return {
            send: async (command) => {
                const { Names, WithDecryption } = command.input;
                console.log('📥 Mock Parameter Store request:', { Names, WithDecryption });

                const parameters = Names.map(name => {
                    const value = parameterMap[name];
                    if (value === undefined) {
                        console.warn(`⚠️  Parameter not found: ${name}`);
                        return null;
                    }
                    
                    console.log(`✅ Retrieved parameter: ${name} = ${name.includes('Secret') ? '[HIDDEN]' : value}`);
                    return {
                        Name: name,
                        Value: value,
                        Type: WithDecryption ? 'SecureString' : 'String'
                    };
                }).filter(Boolean);

                return {
                    Parameters: parameters,
                    InvalidParameters: []
                };
            }
        };
    }
    
    const awsSdk = require("@aws-sdk/client-ssm");
    awsSdk.SSMClient = MockSSMClient;
}

const ssmClient = new SSMClient({ region: process.env.AWS_REGION || "us-east-1" });

/**
 * Fetch parameters from AWS Parameter Store or local environment
 * @param {Array<string>} paramNames - Array of parameter names to fetch
 * @param {boolean} withDecryption - Whether to decrypt SecureString parameters
 * @returns {Promise<Object>} Object mapping parameter names to values
 */
async function getParameters(paramNames, withDecryption = false) {
    // If running in SAM local or USE_LOCAL_ENV flag is set, load from local-env.json
    if (process.env.AWS_SAM_LOCAL === 'true' || process.env.USE_LOCAL_ENV === 'true') {
        console.log('🔧 Using local environment configuration instead of Parameter Store');
        
        let localConfig = {};
        const possiblePaths = [
            path.join(__dirname, '../../local-env.json'),
            path.join(process.cwd(), 'local-env.json'),
            path.join('/var/task', 'local-env.json'),
            path.join('/var/task', '../../local-env.json')
        ];
        
        for (const envPath of possiblePaths) {
            try {
                if (fs.existsSync(envPath)) {
                    localConfig = JSON.parse(fs.readFileSync(envPath, 'utf8'));
                    console.log('✅ Loaded local configuration from:', envPath);
                    break;
                }
            } catch (error) {
                console.warn('⚠️  Failed to load config from', envPath, ':', error.message);
            }
        }
        
        if (Object.keys(localConfig).length === 0) {
            throw new Error('❌ No local-env.json found and no default configuration available');
        }
        
        // Map parameter names to local config values
        const parameterMap = {
            '/WeatherAdvisor/Config/UserLocation': localConfig.USER_LOCATION,
            '/WeatherAdvisor/Config/MorningRainThresholds': localConfig.MORNING_RAIN_THRESHOLDS,
            '/WeatherAdvisor/Config/AfternoonAlertThreshold': localConfig.AFTERNOON_ALERT_THRESHOLD,
            '/WeatherAdvisor/Config/WindOverrideThreshold': localConfig.WIND_OVERRIDE_THRESHOLD,
            '/WeatherAdvisor/Config/RecipientEmail': localConfig.RECIPIENT_EMAIL,
            '/WeatherAdvisor/Config/SenderEmail': localConfig.SENDER_EMAIL,
            '/WeatherAdvisor/Secrets/GoogleWeatherAPIKey': localConfig.GOOGLE_WEATHER_API_KEY,
            '/WeatherAdvisor/Secrets/SendGridAPIKey': localConfig.SENDGRID_API_KEY,
            '/WeatherAdvisor/Secrets/GmailAPIClientSecret': localConfig.GMAIL_CLIENT_SECRET
        };
        
        // Convert to the expected format
        const parameters = {};
        paramNames.forEach(name => {
            const value = parameterMap[name];
            if (value !== undefined) {
                parameters[name] = value;
                console.log(`✅ Retrieved local parameter: ${name} = ${name.includes('Secret') ? '[HIDDEN]' : value}`);
            } else {
                console.warn(`⚠️  Parameter not found in local config: ${name}`);
            }
        });
        
        return parameters;
    }
    
    // Otherwise, use real Parameter Store
    const command = new GetParametersCommand({
        Names: paramNames,
        WithDecryption: withDecryption,
    });
    const response = await ssmClient.send(command);
    const parameters = {};
    response.Parameters.forEach(param => {
        parameters[param.Name] = param.Value;
    });
    return parameters;
}

/**
 * Load Firebase service account credentials
 * @returns {Promise<Object>} Firebase service account JSON
 */
async function loadFirebaseCredentials() {
    try {
        // For local development, try to load from file first
        if (process.env.AWS_SAM_LOCAL === 'true' || process.env.USE_LOCAL_ENV === 'true') {
            const localConfigPath = path.join(__dirname, '../../local-env.json');
            if (fs.existsSync(localConfigPath)) {
                const localConfig = JSON.parse(fs.readFileSync(localConfigPath, 'utf8'));
                if (localConfig.FIREBASE_SERVICE_ACCOUNT) {
                    console.log('✅ Loaded Firebase credentials from local-env.json');
                    // Handle both string and object formats
                    return typeof localConfig.FIREBASE_SERVICE_ACCOUNT === 'string'
                        ? JSON.parse(localConfig.FIREBASE_SERVICE_ACCOUNT)
                        : localConfig.FIREBASE_SERVICE_ACCOUNT;
                }
            }
            
            // Fallback: try to load from firebase-service-account.json
            const firebasePath = path.join(__dirname, '../../firebase-service-account.json');
            if (fs.existsSync(firebasePath)) {
                console.log('✅ Loaded Firebase credentials from firebase-service-account.json');
                return JSON.parse(fs.readFileSync(firebasePath, 'utf8'));
            }
            
            console.warn('⚠️ Firebase credentials not found in local environment');
            return null;
        }
        
        // Load from Parameter Store in production
        const secretParams = await getParameters([
            '/WeatherAdvisor/Secrets/FirebaseServiceAccount'
        ], true);
        
        const firebaseCredentials = secretParams['/WeatherAdvisor/Secrets/FirebaseServiceAccount'];
        if (firebaseCredentials) {
            console.log('✅ Loaded Firebase credentials from Parameter Store');
            return JSON.parse(firebaseCredentials);
        }
        
        console.warn('⚠️ Firebase credentials not found in Parameter Store');
        return null;
    } catch (error) {
        console.error('❌ Failed to load Firebase credentials:', error.message);
        return null;
    }
}

/**
 * Load all configuration for the Weather Advisor application
 * @returns {Promise<{config: Object, secrets: Object}>} Configuration and secrets objects
 */
async function loadConfiguration() {
    // Fetch configuration parameters
    const configParams = await getParameters([
        '/WeatherAdvisor/Config/UserLocation',
        '/WeatherAdvisor/Config/MorningRainThresholds',
        '/WeatherAdvisor/Config/AfternoonAlertThreshold',
        '/WeatherAdvisor/Config/WindOverrideThreshold',
        '/WeatherAdvisor/Config/BikeMaxPrecipitation',
        '/WeatherAdvisor/Config/BikeMaxWind',
        '/WeatherAdvisor/Config/BikeMinTemp',
        '/WeatherAdvisor/Config/BikeMaxTemp',
        '/WeatherAdvisor/Config/RecipientEmail',
        '/WeatherAdvisor/Config/SenderEmail'
    ]);

    // Fetch secure secrets
    const secretParams = await getParameters([
        '/WeatherAdvisor/Secrets/GoogleWeatherAPIKey',
        '/WeatherAdvisor/Secrets/SendGridAPIKey',
        '/WeatherAdvisor/Secrets/GmailAPIClientSecret'
    ], true);

    const config = {};
    for (const key in configParams) {
        const paramName = key.split('/').pop();
        if (['UserLocation', 'MorningRainThresholds'].includes(paramName)) {
            config[paramName] = JSON.parse(configParams[key]);
        } else {
            config[paramName] = configParams[key];
        }
    }

    const secrets = {};
    for (const key in secretParams) {
        const paramName = key.split('/').pop();
        if (paramName === 'GmailAPIClientSecret') {
            secrets[paramName] = JSON.parse(secretParams[key]);
        } else {
            secrets[paramName] = secretParams[key];
        }
    }

    console.log('✅ Configuration loaded successfully');
    
    return { config, secrets };
}

module.exports = {
    getParameters,
    loadConfiguration,
    loadFirebaseCredentials
};

