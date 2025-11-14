/**
 * Afternoon Commute Alert Lambda Handler
 * 
 * Main entry point for the afternoon commute alert Lambda function
 * Now uses the generic commuteHandler for consolidated logic.
 */

const { handler: genericHandler } = require('./commuteHandler');
const { generateAfternoonEmail } = require('../templates/afternoonEmailTemplate');

const AFTERNOON_START_HOUR = 16; // 4 PM
const AFTERNOON_END_HOUR = 19;   // 7 PM
const COMMUTE_TYPE = 'afternoon';

/**
 * Lambda handler for afternoon commute alert
 * @param {Object} event - Lambda event object
 * @returns {Promise<Object>} Lambda response object
 */
async function handler(event) {
    return genericHandler(
        event,
        COMMUTE_TYPE,
        AFTERNOON_START_HOUR,
        AFTERNOON_END_HOUR,
        generateAfternoonEmail
    );
}

module.exports = { handler };
