/**
 * Unified Error Handling System
 * 
 * Provides consistent error handling across backend and serverless environments
 * with proper error classification and response formatting
 */

const { logger } = require('./logger');

/**
 * Custom error classes for different types of errors
 */
class AppError extends Error {
    constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
        super(message);
        this.name = this.constructor.name;
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.isOperational = true;
        
        Error.captureStackTrace(this, this.constructor);
    }
}

class ValidationError extends AppError {
    constructor(message, details = null) {
        super(message, 400, 'VALIDATION_ERROR', details);
    }
}

class AuthenticationError extends AppError {
    constructor(message = 'Authentication failed') {
        super(message, 401, 'AUTHENTICATION_ERROR');
    }
}

class AuthorizationError extends AppError {
    constructor(message = 'Insufficient permissions') {
        super(message, 403, 'AUTHORIZATION_ERROR');
    }
}

class NotFoundError extends AppError {
    constructor(resource = 'Resource') {
        super(`${resource} not found`, 404, 'NOT_FOUND');
    }
}

class ConflictError extends AppError {
    constructor(message = 'Resource conflict') {
        super(message, 409, 'CONFLICT');
    }
}

class RateLimitError extends AppError {
    constructor(message = 'Rate limit exceeded') {
        super(message, 429, 'RATE_LIMIT_EXCEEDED');
    }
}

class ExternalServiceError extends AppError {
    constructor(service, message = 'External service error', originalError = null) {
        super(`${service}: ${message}`, 502, 'EXTERNAL_SERVICE_ERROR', {
            service,
            originalError: originalError ? {
                message: originalError.message,
                code: originalError.code
            } : null
        });
    }
}

/**
 * Error handler for Express-like middleware
 */
function expressErrorHandler(error, req, res, next) {
    const requestId = req.id || req.headers['x-request-id'] || 'unknown';
    const requestLogger = logger.withContext({ requestId, url: req.url, method: req.method });
    
    // Log the error
    requestLogger.error('Request error', error, {
        body: req.body,
        query: req.query,
        params: req.params
    });
    
    // Handle known errors
    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            success: false,
            error: {
                code: error.code,
                message: error.message,
                details: error.details
            },
            requestId
        });
    }
    
    // Handle unknown errors
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    res.status(500).json({
        success: false,
        error: {
            code: 'INTERNAL_ERROR',
            message: 'An unexpected error occurred',
            ...(isDevelopment && { 
                details: {
                    message: error.message,
                    stack: error.stack
                }
            })
        },
        requestId
    });
}

/**
 * Error handler for Lambda functions
 */
function lambdaErrorHandler(error, context = {}) {
    const functionName = process.env.AWS_LAMBDA_FUNCTION_NAME || 'unknown';
    const requestId = context.awsRequestId || 'unknown';
    const lambdaLogger = logger.withContext({ functionName, requestId });
    
    // Log the error
    lambdaLogger.error('Lambda function error', error, context);
    
    // Handle known errors
    if (error instanceof AppError) {
        return {
            statusCode: error.statusCode,
            body: JSON.stringify({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                    details: error.details
                },
                requestId
            })
        };
    }
    
    // Handle unknown errors
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    return {
        statusCode: 500,
        body: JSON.stringify({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An unexpected error occurred',
                ...(isDevelopment && { 
                    details: {
                        message: error.message,
                        stack: error.stack
                    }
                })
            },
            requestId
        })
    };
}

/**
 * Async error wrapper for Express routes
 */
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

/**
 * Async error wrapper for Lambda functions
 */
function lambdaAsyncHandler(fn) {
    return async (event, context) => {
        try {
            return await fn(event, context);
        } catch (error) {
            return lambdaErrorHandler(error, context);
        }
    };
}

/**
 * Retry mechanism with exponential backoff
 */
async function withRetry(fn, maxRetries = 3, baseDelay = 1000) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;
            
            // Don't retry on client errors (4xx)
            if (error instanceof AppError && error.statusCode >= 400 && error.statusCode < 500) {
                throw error;
            }
            
            if (attempt === maxRetries) {
                break;
            }
            
            const delay = baseDelay * Math.pow(2, attempt - 1);
            logger.warn(`Attempt ${attempt} failed, retrying in ${delay}ms`, { 
                error: error.message,
                attempt,
                maxRetries
            });
            
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
    
    throw lastError;
}

module.exports = {
    // Error classes
    AppError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ConflictError,
    RateLimitError,
    ExternalServiceError,
    
    // Error handlers
    expressErrorHandler,
    lambdaErrorHandler,
    
    // Async wrappers
    asyncHandler,
    lambdaAsyncHandler,
    
    // Utilities
    withRetry
};
