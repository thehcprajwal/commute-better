/**
 * Generic Commute Advisor Lambda Handler
 * 
 * This handler consolidates the common logic for both morning and afternoon commute advisories.
 * It dynamically adjusts based on the provided commute type (morning/afternoon),
 * direction (home-to-work/work-to-home), time window, and email template.
 */

const { loadConfiguration, loadFirebaseCredentials } = require('../config/parameterStore');
const { initializeFirestore, getAllActiveSubscriptions, updateLastEmailSent } = require('../repositories/subscriptionRepository');
const { getRouteWeatherForMultipleHours } = require('../services/weatherService');
const { getRouteWeatherPoints } = require('../services/directionsService');
const { sendEmail } = require('../services/emailService');
const { analyzeTimeWindows, getFutureTimeSlotsInWindow } = require('../utils/commuteLogic'); // Updated import
const { getTransportRecommendationsForTimeSlots } = require('../utils/transportRecommendation');

// Cache Firestore initialization
let isFirestoreInitialized = false;

/**
 * Send a personalized commute email to a single user
 * @param {Object} subscription - User subscription data
 * @param {Object} secrets - API keys and secrets
 * @param {Object} config - Configuration data
 * @param {string} commuteType - 'morning' or 'afternoon'
 * @param {number} startHour - Start hour of the commute window
 * @param {number} endHour - End hour of the commute window
 * @param {Function} emailTemplateGenerator - Function to generate email content
 * @returns {Promise<Object>} Email result
 */
async function sendCommuteEmailToUser(
    subscription,
    secrets,
    config,
    commuteType,
    startHour,
    endHour,
    emailTemplateGenerator
) {
    try {
        console.log(`\n📧 Processing ${commuteType} email for: ${subscription.email}`);

        const { email, homeCoordinates, workCoordinates, unsubscribeToken } = subscription;
        const googleAPIKey = secrets.GoogleWeatherAPIKey;
        const senderEmail = config.SenderEmail || 'noreply@weatherwise.com';
        const sendGridApiKey = secrets.SendGridAPIKey;
        const gmailClientSecret = secrets.GmailAPIClientSecret;

        // Validate required data
        if (!homeCoordinates || !workCoordinates || !googleAPIKey) {
            throw new Error(`Missing coordinates or API key for ${email}`);
        }

        // Determine route direction
        let originLat, originLng, destLat, destLng;
        if (commuteType === 'morning') {
            originLat = homeCoordinates.latitude;
            originLng = homeCoordinates.longitude;
            destLat = workCoordinates.latitude;
            destLng = workCoordinates.longitude;
            console.log(`🗺️  Getting route from home to work for ${email}`);
        } else { // afternoon
            originLat = workCoordinates.latitude;
            originLng = workCoordinates.longitude;
            destLat = homeCoordinates.latitude;
            destLng = homeCoordinates.longitude;
            console.log(`🗺️  Getting route from work to home for ${email}`);
        }

        // STEP 1: Get future time slots in window (30-minute granularity)
        const futureTimeSlots = getFutureTimeSlotsInWindow(startHour, endHour);

        if (futureTimeSlots.length === 0) {
            console.log(`⚠️  No future time slots in window for ${email}, skipping`);
            return {
                email,
                success: false,
                error: `No future time slots in ${commuteType} window`
            };
        }

        const hourlyAnalysisWithTraffic = [];
        let baseRouteData = null; // To store route data for weather check points

        // For each time slot, get route data (with traffic) and weather data
        for (const slot of futureTimeSlots) {
            const departureTime = new Date();
            departureTime.setHours(slot.hour, slot.minute, 0, 0);
            const departureTimestamp = Math.floor(departureTime.getTime() / 1000); // Unix timestamp

            console.log(`\n🗺️  Getting route and weather for ${commuteType} at ${slot.hour}:${slot.minute === 0 ? '00' : slot.minute} for ${email}`);

            let currentRouteData;
            try {
                currentRouteData = await getRouteWeatherPoints(
                    originLat,
                    originLng,
                    destLat,
                    destLng,
                    googleAPIKey,
                    10, // Sample 10 points along route
                    departureTimestamp // Pass specific departure time for traffic
                );
                if (!baseRouteData) {
                    baseRouteData = currentRouteData; // Store the first successful route data for weather points
                }
                console.log(`✅ Route obtained: ${currentRouteData.route.distance} (${currentRouteData.route.durationInTraffic})`);
            } catch (routeError) {
                console.error(`❌ Error fetching route for ${slot.hour}:${slot.minute === 0 ? '00' : slot.minute}:`, routeError.message);
                hourlyAnalysisWithTraffic.push({
                    hour: slot.hour,
                    minute: slot.minute,
                    formatted: slot.formatted,
                    weatherData: null,
                    routeData: null,
                    dataAvailable: false,
                    error: routeError.message
                });
                continue; // Skip weather fetching if route failed
            }

            // Fetch weather for this specific time slot
            const weatherAnalysisForSlot = await getRouteWeatherForMultipleHours(
                currentRouteData.weatherCheckPoints,
                [{ hour: slot.hour, minute: slot.minute }], // Fetch weather for this single slot
                googleAPIKey
            );

            const weatherData = weatherAnalysisForSlot[0]?.weatherData || null;

            hourlyAnalysisWithTraffic.push({
                hour: slot.hour,
                minute: slot.minute,
                formatted: slot.formatted,
                weatherData: weatherData,
                routeData: currentRouteData.route, // Include route data for this specific slot
                dataAvailable: weatherData !== null,
            });
        }

        // STEP 4: Analyze time windows to find best/worst times, including car departure time and traffic
        const timeAnalysis = analyzeTimeWindows(hourlyAnalysisWithTraffic, baseRouteData?.route); // Pass baseRouteData for overall route info


        // STEP 5: Get transport recommendations for each time slot
        const timeSlotsWithTransport = getTransportRecommendationsForTimeSlots(
            timeAnalysis.allTimes,
            config,
            subscription.preferences?.transportMode // Pass user's preferred transport mode
        );

        // STEP 6: Generate email content with all the new data
        const emailContent = emailTemplateGenerator({
            timeAnalysis: {
                ...timeAnalysis,
                timeSlotsWithTransport
            },
            routeInfo: baseRouteData?.route,
            unsubscribeToken
        });

        // STEP 7: Send email
        const emailResult = await sendEmail(
            email,
            senderEmail,
            emailContent.subject,
            emailContent.htmlContent,
            emailContent.textContent,
            sendGridApiKey,
            gmailClientSecret
        );

        if (emailResult.success) {
            await updateLastEmailSent(email, commuteType);
            console.log(`✅ ${commuteType} email sent to ${email} via ${emailResult.provider}`);
            console.log(`   📊 Best time: ${timeAnalysis.bestTime?.formatted || 'N/A'}`); // Use formatted time
            console.log(`   🚴 Transport: ${timeSlotsWithTransport[0]?.transport?.mode || 'N/A'}`);
        } else {
            console.error(`❌ Failed to send ${commuteType} email to ${email}`);
        }

        return {
            email,
            success: emailResult.success,
            provider: emailResult.provider,
            bestTime: timeAnalysis.bestTime?.formatted,
            transportMode: timeSlotsWithTransport[0]?.transport?.mode,
            carCommuteDuration: timeAnalysis.bestTime?.carCommuteDuration // Include specific car commute duration for best time
        };

    } catch (error) {
        console.error(`❌ Error processing ${subscription.email} for ${commuteType}:`, error.message);
        return {
            email: subscription.email,
            success: false,
            error: error.message
        };
    }
}

/**
 * Generic Lambda handler for commute advisor functions
 * @param {Object} event - Lambda event object
 * @param {string} commuteType - 'morning' or 'afternoon'
 * @param {number} startHour - Start hour of the commute window
 * @param {number} endHour - End hour of the commute window
 * @param {Function} emailTemplateGenerator - Function to generate email content
 * @returns {Promise<Object>} Lambda response object
 */
async function handler(event, commuteType, startHour, endHour, emailTemplateGenerator) {
    console.log(`\n${commuteType === 'morning' ? '🌅' : '🌆'} ${commuteType} Commute Advisor Lambda invoked`);
    console.log('📅 Event:', JSON.stringify(event, null, 2));

    try {
        // Initialize Firestore if not already done
        if (!isFirestoreInitialized) {
            const firebaseCredentials = await loadFirebaseCredentials();
            if (!firebaseCredentials) {
                throw new Error('Firebase credentials not found. Cannot fetch subscriptions.');
            }
            initializeFirestore(firebaseCredentials);
            isFirestoreInitialized = true;
        }

        // Load configuration and secrets
        const { config, secrets } = await loadConfiguration();
        console.log('✅ Configuration loaded');

        // Fetch all active subscriptions from Firestore
        const subscriptions = await getAllActiveSubscriptions();
        console.log(`📊 Found ${subscriptions.length} active subscriptions`);

        if (subscriptions.length === 0) {
            console.log('ℹ️ No active subscriptions found. Nothing to send.');
            return {
                statusCode: 200,
                body: JSON.stringify({
                    message: 'No active subscriptions found',
                    count: 0
                })
            };
        }

        // Process all subscriptions sequentially
        const results = [];
        for (const subscription of subscriptions) {
            // Use personalized time windows based on user preferences
            const userPreferences = subscription.preferences || {};
            const morningTime = userPreferences.morningTime || '06:00';
            const afternoonTime = userPreferences.afternoonTime || '14:00';
            
            // Calculate time windows based on preferred departure times
            const morningStartHour = parseInt(morningTime.split(':')[0]) - 1; // 1 hour before preferred time
            const morningEndHour = parseInt(morningTime.split(':')[0]) + 2;   // 2 hours after preferred time
            
            const afternoonStartHour = parseInt(afternoonTime.split(':')[0]) - 1; // 1 hour before preferred time
            const afternoonEndHour = parseInt(afternoonTime.split(':')[0]) + 2;   // 2 hours after preferred time
            
            const startHour = commuteType === 'morning' ? morningStartHour : afternoonStartHour;
            const endHour = commuteType === 'morning' ? morningEndHour : afternoonEndHour;
            
            const result = await sendCommuteEmailToUser(
                subscription,
                secrets,
                config,
                commuteType,
                startHour,
                endHour,
                emailTemplateGenerator
            );
            results.push(result);
        }

        // Count successes and failures
        const successCount = results.filter(r => r.success).length;
        const failureCount = results.length - successCount;

        console.log(`\n📈 Summary: ${successCount} sent, ${failureCount} failed out of ${results.length} total`);

        return {
            statusCode: 200,
            body: JSON.stringify({
                message: `${commuteType} Commute Advisor function executed successfully!`,
                totalSubscriptions: subscriptions.length,
                successCount,
                failureCount,
                results: results.map(r => ({
                    email: r.email,
                    success: r.success,
                    provider: r.provider
                }))
            })
        };

    } catch (error) {
        console.error(`❌ Error in ${commuteType} Commute Advisor Lambda:`, error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                message: `Error executing ${commuteType} Commute Advisor function.`,
                error: error.message
            })
        };
    }
}

module.exports = { handler, sendCommuteEmailToUser };
