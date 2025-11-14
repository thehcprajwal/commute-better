/**
 * Validation Utilities
 * 
 * Input validation for email and coordinates
 */

/**
 * Validate email format
 * @param {string} email - Email address to validate
 * @returns {Object} { valid: boolean, error: string|null }
 */
function validateEmail(email) {
    if (!email || typeof email !== 'string') {
        return { valid: false, error: 'Email is required' };
    }

    // Basic email regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!emailRegex.test(email)) {
        return { valid: false, error: 'Invalid email format' };
    }

    if (email.length > 254) {
        return { valid: false, error: 'Email is too long' };
    }

    return { valid: true, error: null };
}

/**
 * Validate coordinate string format
 * @param {string} coordinates - Coordinates in "latitude, longitude" format
 * @param {string} fieldName - Field name for error messages (e.g., "home", "work")
 * @returns {Object} { valid: boolean, error: string|null, parsed: Object|null }
 */
function validateCoordinates(coordinates, fieldName = 'coordinates') {
    if (!coordinates || typeof coordinates !== 'string') {
        return { valid: false, error: `${fieldName} coordinates are required`, parsed: null };
    }

    // Split by comma
    const parts = coordinates.split(',').map(s => s.trim());
    
    if (parts.length !== 2) {
        return { 
            valid: false, 
            error: `${fieldName} coordinates must be in format "latitude, longitude"`,
            parsed: null 
        };
    }

    const [latStr, lngStr] = parts;

    // Parse to numbers
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    // Check if valid numbers
    if (isNaN(lat) || isNaN(lng)) {
        return { 
            valid: false, 
            error: `${fieldName} coordinates must be valid numbers`,
            parsed: null 
        };
    }

    // Validate latitude range (-90 to 90)
    if (lat < -90 || lat > 90) {
        return { 
            valid: false, 
            error: `${fieldName} latitude must be between -90 and 90`,
            parsed: null 
        };
    }

    // Validate longitude range (-180 to 180)
    if (lng < -180 || lng > 180) {
        return { 
            valid: false, 
            error: `${fieldName} longitude must be between -180 and 180`,
            parsed: null 
        };
    }

    return { 
        valid: true, 
        error: null,
        parsed: { latitude: lat, longitude: lng }
    };
}

/**
 * Validate subscription request data
 * @param {Object} data - Request data { email, home, work, departureTime, transportMode }
 * @returns {Object} { valid: boolean, errors: Array, sanitized: Object|null }
 */
function validateSubscriptionData(data) {
    const errors = [];
    const sanitized = {};

    // Validate email
    const emailValidation = validateEmail(data.email);
    if (!emailValidation.valid) {
        errors.push(emailValidation.error);
    } else {
        sanitized.email = data.email.toLowerCase().trim();
    }

    // Validate home coordinates
    const homeValidation = validateCoordinates(data.home, 'Home');
    if (!homeValidation.valid) {
        errors.push(homeValidation.error);
    } else {
        sanitized.home = data.home.trim();
        sanitized.homeCoordinates = homeValidation.parsed;
    }

    // Validate work coordinates
    const workValidation = validateCoordinates(data.work, 'Work');
    if (!workValidation.valid) {
        errors.push(workValidation.error);
    } else {
        sanitized.work = data.work.trim();
        sanitized.workCoordinates = workValidation.parsed;
    }

    // Validate departure time (optional)
    if (data.departureTime) {
        sanitized.departureTime = data.departureTime.trim();
    }

    // Validate transport mode (optional)
    if (data.transportMode) {
        const validModes = ['driving', 'transit', 'walking', 'cycling'];
        if (validModes.includes(data.transportMode)) {
            sanitized.transportMode = data.transportMode;
        } else {
            errors.push('Invalid transport mode');
        }
    }

    return {
        valid: errors.length === 0,
        errors: errors,
        sanitized: errors.length === 0 ? sanitized : null
    };
}

/**
 * Validate unsubscribe token format
 * @param {string} token - UUID token
 * @returns {Object} { valid: boolean, error: string|null }
 */
function validateUnsubscribeToken(token) {
    if (!token || typeof token !== 'string') {
        return { valid: false, error: 'Unsubscribe token is required' };
    }

    // UUID v4 format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    
    if (!uuidRegex.test(token)) {
        return { valid: false, error: 'Invalid unsubscribe token format' };
    }

    return { valid: true, error: null };
}

module.exports = {
    validateEmail,
    validateCoordinates,
    validateSubscriptionData,
    validateUnsubscribeToken
};


