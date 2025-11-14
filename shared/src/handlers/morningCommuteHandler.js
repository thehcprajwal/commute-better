/**
 * Morning Commute Advisor Lambda Handler
 * 
 * Main entry point for the morning commute advisor Lambda function
 * Now uses the generic commuteHandler for consolidated logic.
 */

const { handler: genericHandler } = require('./commuteHandler');
const { generateMorningEmail } = require('../templates/morningEmailTemplate');

const MORNING_START_HOUR = 7;
const MORNING_END_HOUR = 10;
const COMMUTE_TYPE = 'morning';

/**
 * Lambda handler for morning commute advisor
 * @param {Object} event - Lambda event object
 * @returns {Promise<Object>} Lambda response object
 */
async function handler(event) {
    return genericHandler(
        event,
        COMMUTE_TYPE,
        MORNING_START_HOUR,
        MORNING_END_HOUR,
        generateMorningEmail
    );
}

module.exports = { handler };
