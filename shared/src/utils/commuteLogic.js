/**
 * Commute Logic Module
 * 
 * Contains business logic for determining commute advice and alerts
 */

/**
 * Determine morning commute advice based on weather conditions
 * @param {Object} weatherData - Processed weather data
 * @param {Object} config - Configuration with thresholds
 * @returns {string} Commute advice text
 */
function getCommuteAdvice(weatherData, config) {
    if (!weatherData) {
        return "Unable to get weather data for advice.";
    }

    try {
        const rainThresholds = config.MorningRainThresholds;
        const windOverrideThreshold = parseFloat(config.WindOverrideThreshold);

        if (!rainThresholds || typeof windOverrideThreshold !== 'number' || isNaN(windOverrideThreshold)) {
            return "Configuration error: Invalid thresholds.";
        }

        let advice = "Safe";
        let adviceReason = [];

        // Convert precipitation chance to percentage for comparison
        const precipitationPercentage = (weatherData.precipitation_chance || 0) * 100;

        // Check wind override first
        if (weatherData.wind_speed > windOverrideThreshold) {
            return `Avoid - High winds expected (${weatherData.wind_speed.toFixed(1)} km/h).`;
        }

        // Check rain thresholds
        if (precipitationPercentage >= rainThresholds.avoid) {
            advice = "Avoid";
            adviceReason.push("High chance of rain");
        } else if (precipitationPercentage >= rainThresholds.caution) {
            advice = "Caution";
            adviceReason.push("Moderate chance of rain");
        }

        if (adviceReason.length > 0) {
            return `${advice} - ${adviceReason.join(", ")}.`;
        } else {
            return `${advice}.`;
        }
    } catch (error) {
        console.error("❌ Error in getCommuteAdvice:", error);
        return "Error generating advice.";
    }
}

/**
 * Formats a 24-hour time to AM/PM format.
 * @param {number} hour - The hour (0-23).
 * @param {number} minute - The minute (0-59).
 * @returns {string} Formatted time string (e.g., "7:00 AM", "1:30 PM").
 */
function formatTimeAmPm(hour, minute) {
    const date = new Date();
    date.setHours(hour, minute, 0, 0);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/**
 * Check if afternoon alert should be triggered
 * @param {Object} weatherData - Processed weather data
 * @param {Object} config - Configuration with alert threshold
 * @returns {Object} Object with showAlert boolean and reason
 */
function checkAfternoonAlert(weatherData, config) {
    if (!weatherData) {
        return { showAlert: false, reason: "Unable to get weather data for alert." };
    }

    try {
        const afternoonAlertThreshold = parseFloat(config.AfternoonAlertThreshold);
        
        if (typeof afternoonAlertThreshold !== 'number' || isNaN(afternoonAlertThreshold)) {
            return { showAlert: false, reason: "Invalid alert threshold configuration." };
        }

        // Convert threshold from percentage to decimal for comparison
        const thresholdDecimal = afternoonAlertThreshold / 100;
        const precipitationPercentage = (weatherData.precipitation_chance || 0) * 100;

        if (weatherData.precipitation_chance >= thresholdDecimal) {
            return { 
                showAlert: true, 
                reason: `Precipitation chance (${precipitationPercentage.toFixed(0)}%) is above threshold (${afternoonAlertThreshold}%).` 
            };
        }

        return { 
            showAlert: false, 
            reason: `Precipitation chance (${precipitationPercentage.toFixed(0)}%) is below threshold (${afternoonAlertThreshold}%).` 
        };
    } catch (error) {
        console.error("❌ Error in checkAfternoonAlert:", error);
        return { showAlert: false, reason: "Error checking alert conditions." };
    }
}

/**
 * Analyze multiple time slots to find best and worst departure times
 * @param {Array<Object>} timeSlots - Array of {hour, minute, formatted, weatherData, routeData} objects
 * @param {Object} overallRouteInfo - Object containing overall route details, including durationInTraffic (used for car departure time calculation)
 * @returns {Object} Analysis with best time, worst time, and recommendations
 */
function analyzeTimeWindows(timeSlots, overallRouteInfo) {
    if (!timeSlots || timeSlots.length === 0) {
        return {
            bestTime: null,
            worstTime: null,
            allTimes: [],
            recommendation: "Unable to analyze time windows",
            carDepartureTime: null,
            carCommuteDuration: null
        };
    }

    const now = new Date();
    let carDepartureTime = null;

    if (overallRouteInfo && overallRouteInfo.durationInTraffic) {
        // Parse durationInTraffic (e.g., "1 hour 30 mins") into seconds
        const durationParts = overallRouteInfo.durationInTraffic.match(/(\d+)\s*(hour|min|day)s?/g);
        let totalDurationSeconds = 0;
        if (durationParts) {
            durationParts.forEach(part => {
                const [value, unit] = part.split(' ');
                if (unit.startsWith('hour')) {
                    totalDurationSeconds += parseInt(value) * 3600;
                } else if (unit.startsWith('min')) {
                    totalDurationSeconds += parseInt(value) * 60;
                }
            });
        } else {
            // Fallback if regex fails, try to parse directly if it's just "X min" or "X hour"
            const minutesMatch = overallRouteInfo.durationInTraffic.match(/(\d+)\s*min/);
            if (minutesMatch) {
                totalDurationSeconds = parseInt(minutesMatch[1]) * 60;
            } else {
                const hoursMatch = overallRouteInfo.durationInTraffic.match(/(\d+)\s*hour/);
                if (hoursMatch) {
                    totalDurationSeconds = parseInt(hoursMatch[1]) * 3600;
                }
            }
        }

        // Calculate suggested departure time for car to arrive around the start of the first commute window slot
        const earliestCommuteSlot = timeSlots[0];
        const targetArrivalTime = new Date();
        targetArrivalTime.setHours(earliestCommuteSlot.hour, earliestCommuteSlot.minute, 0, 0);

        // If target arrival time is in the past, adjust to next day or current time + buffer
        if (targetArrivalTime.getTime() < now.getTime()) {
            targetArrivalTime.setDate(targetArrivalTime.getDate() + 1); // Aim for next day
            if (targetArrivalTime.getTime() < now.getTime()) { // If still in past (e.g., window is 7-10am, current time is 11am)
                targetArrivalTime.setHours(now.getHours() + 1, 0, 0, 0); // Aim for 1 hour from now
            }
        }

        const departureTimeMillis = targetArrivalTime.getTime() - (totalDurationSeconds * 1000);
        carDepartureTime = new Date(departureTimeMillis);
    }

    // Filter out slots without weather data or route data
    const validSlots = timeSlots.filter(slot => slot.dataAvailable && slot.weatherData && slot.routeData);

    if (validSlots.length === 0) {
        return {
            bestTime: null,
            worstTime: null,
            allTimes: [],
            recommendation: "No weather or route data available for any time slot",
            carDepartureTime: null,
            carCommuteDuration: null
        };
    }

    // Score each time slot (lower score = better conditions)
    const scoredSlots = validSlots.map(slot => {
        const weather = slot.weatherData;
        const trafficDurationText = slot.routeData?.durationInTraffic;
        let trafficDurationMinutes = 0;

        // Convert traffic duration text (e.g., "30 mins", "1 hour 15 mins") to minutes
        if (trafficDurationText) {
            const parts = trafficDurationText.match(/(\d+)\s*(hour|min)s?/g);
            if (parts) {
                parts.forEach(part => {
                    const [value, unit] = part.split(' ');
                    if (unit.startsWith('hour')) {
                        trafficDurationMinutes += parseInt(value) * 60;
                    } else if (unit.startsWith('min')) {
                        trafficDurationMinutes += parseInt(value);
                    }
                });
            }
        }
        
        // Calculate score based on precipitation, wind, and traffic duration
        // Precipitation: 0-100%, Wind: typically 0-50 km/h, Traffic: minutes
        const precipScore = (weather.precipitation_chance || 0) * 100; // 0-100
        const windScore = (weather.wind_speed || 0); // 0-50+
        const trafficScore = trafficDurationMinutes / 5; // Example: 5 minutes of traffic adds 1 point to score

        const totalScore = precipScore + (windScore * 2) + trafficScore; // Weight wind and traffic

        return {
            ...slot,
            score: totalScore,
            precipPercent: (weather.precipitation_chance || 0) * 100,
            windSpeed: weather.wind_speed || 0,
            temp: weather.temperature_celsius,
            carCommuteDuration: trafficDurationText // Store traffic duration for this specific slot
        };
    });

    // Sort by score (best = lowest score)
    scoredSlots.sort((a, b) => a.score - b.score);

    const bestTime = scoredSlots[0];
    const worstTime = scoredSlots[scoredSlots.length - 1];

    // Generate recommendation
    let recommendation = '';
    const scoreDiff = worstTime.score - bestTime.score;
    
    const bestTimeFormatted = formatTimeAmPm(bestTime.hour, bestTime.minute);
    const worstTimeFormatted = formatTimeAmPm(worstTime.hour, worstTime.minute);

    if (scoreDiff > 50) {
        recommendation = `Significant weather and traffic variation. Strongly recommend leaving at ${bestTimeFormatted} to avoid worst conditions at ${worstTimeFormatted}.`;
    } else if (scoreDiff > 20) {
        recommendation = `Moderate weather and traffic variation. Consider leaving at ${bestTimeFormatted} for better conditions.`;
    } else {
        recommendation = `Weather and traffic are relatively consistent throughout the time window. Any time is suitable.`;
    }

    console.log(`\n⏰ Time Window Analysis:`);
    console.log(`   ✅ Best time: ${bestTimeFormatted} (score: ${bestTime.score.toFixed(1)})`);
    console.log(`   ❌ Worst time: ${worstTimeFormatted} (score: ${worstTime.score.toFixed(1)})`);
    console.log(`   📊 Score difference: ${scoreDiff.toFixed(1)}`);

    return {
        bestTime: {
            hour: bestTime.hour,
            minute: bestTime.minute,
            formatted: bestTimeFormatted,
            carCommuteDuration: bestTime.carCommuteDuration // Include specific car commute duration for best time
        },
        worstTime: {
            hour: worstTime.hour,
            minute: worstTime.minute,
            formatted: worstTimeFormatted,
            carCommuteDuration: worstTime.carCommuteDuration // Include specific car commute duration for worst time
        },
        allTimes: scoredSlots,
        scoreDifference: scoreDiff,
        recommendation,
        carDepartureTime: carDepartureTime ? carDepartureTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : null,
        carCommuteDuration: overallRouteInfo ? overallRouteInfo.durationInTraffic : null // This is the overall route duration, not specific to best time
    };
}

/**
 * Get future time slots within a time window with 30-minute granularity.
 * @param {number} startHour - Start hour (24-hour format).
 * @param {number} endHour - End hour (24-hour format).
 * @returns {Array<Object>} Array of future time slots {hour, minute}.
 */
function getFutureTimeSlotsInWindow(startHour, endHour) {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    
    const timeSlots = [];
    for (let hour = startHour; hour <= endHour; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
            // Only include future time slots
            if (hour > currentHour || (hour === currentHour && minute > currentMinute)) {
                timeSlots.push({ hour, minute });
            }
        }
    }
    
    console.log(`⏰ Future time slots in window (${startHour}-${endHour}):`);
    timeSlots.forEach(slot => console.log(`   ${formatTimeAmPm(slot.hour, slot.minute)}`));
    return timeSlots;
}

module.exports = {
    getCommuteAdvice,
    checkAfternoonAlert,
    analyzeTimeWindows,
    formatTimeAmPm, // Export the new function
    getFutureTimeSlotsInWindow // Export the new function
};
