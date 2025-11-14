/**
 * Unified Logging System
 * 
 * Provides consistent logging across backend and serverless environments
 * with proper error handling and structured logging
 */

/**
 * Log levels
 */
const LOG_LEVELS = {
    ERROR: 0,
    WARN: 1,
    INFO: 2,
    DEBUG: 3
};

/**
 * Get current log level from environment
 */
function getLogLevel() {
    const level = process.env.LOG_LEVEL || 'INFO';
    return LOG_LEVELS[level.toUpperCase()] ?? LOG_LEVELS.INFO;
}

/**
 * Format log message with timestamp and context
 */
function formatMessage(level, message, context = {}) {
    const timestamp = new Date().toISOString();
    const logEntry = {
        timestamp,
        level,
        message,
        ...context
    };
    
    // In Lambda, use structured JSON logging
    if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
        return JSON.stringify(logEntry);
    }
    
    // In local/development, use readable format
    const contextStr = Object.keys(context).length > 0 
        ? ` | ${JSON.stringify(context)}` 
        : '';
    
    return `[${timestamp}] ${level}: ${message}${contextStr}`;
}

/**
 * Logger class with different log levels
 */
class Logger {
    constructor(context = {}) {
        this.context = context;
        this.logLevel = getLogLevel();
    }
    
    /**
     * Add context to all log messages
     */
    withContext(additionalContext) {
        return new Logger({ ...this.context, ...additionalContext });
    }
    
    /**
     * Log error message
     */
    error(message, error = null, additionalContext = {}) {
        if (this.logLevel >= LOG_LEVELS.ERROR) {
            const context = { 
                ...this.context, 
                ...additionalContext 
            };
            
            if (error) {
                context.error = {
                    message: error.message,
                    stack: error.stack,
                    name: error.name
                };
            }
            
            console.error(formatMessage('ERROR', message, context));
        }
    }
    
    /**
     * Log warning message
     */
    warn(message, additionalContext = {}) {
        if (this.logLevel >= LOG_LEVELS.WARN) {
            const context = { ...this.context, ...additionalContext };
            console.warn(formatMessage('WARN', message, context));
        }
    }
    
    /**
     * Log info message
     */
    info(message, additionalContext = {}) {
        if (this.logLevel >= LOG_LEVELS.INFO) {
            const context = { ...this.context, ...additionalContext };
            console.log(formatMessage('INFO', message, context));
        }
    }
    
    /**
     * Log debug message
     */
    debug(message, additionalContext = {}) {
        if (this.logLevel >= LOG_LEVELS.DEBUG) {
            const context = { ...this.context, ...additionalContext };
            console.log(formatMessage('DEBUG', message, context));
        }
    }
    
    /**
     * Log API request/response
     */
    apiLog(method, url, statusCode, duration, additionalContext = {}) {
        const context = {
            ...this.context,
            ...additionalContext,
            api: {
                method,
                url,
                statusCode,
                duration: `${duration}ms`
            }
        };
        
        const level = statusCode >= 400 ? 'ERROR' : 'INFO';
        const message = `${method} ${url} - ${statusCode} (${duration}ms)`;
        
        if (level === 'ERROR') {
            this.error(message, null, context);
        } else {
            this.info(message, context);
        }
    }
    
    /**
     * Log email operation
     */
    emailLog(operation, email, success, provider = null, error = null) {
        const context = {
            ...this.context,
            email: {
                operation,
                recipient: email,
                success,
                provider
            }
        };
        
        const message = `Email ${operation} for ${email} - ${success ? 'SUCCESS' : 'FAILED'}${provider ? ` via ${provider}` : ''}`;
        
        if (success) {
            this.info(message, context);
        } else {
            this.error(message, error, context);
        }
    }
}

/**
 * Create logger instance with optional context
 */
function createLogger(context = {}) {
    return new Logger(context);
}

/**
 * Default logger instance
 */
const logger = createLogger();

module.exports = {
    Logger,
    createLogger,
    logger,
    LOG_LEVELS
};
