/**
 * Transport Recommendation Module
 * 
 * Determines the best mode of transport based on weather conditions
 */

/**
 * Default thresholds for transport modes
 */
const DEFAULT_THRESHOLDS = {
    scooterBike: {
        maxPrecipitationPercent: 30,
        maxWindSpeedKmh: 25,
        minTempCelsius: 5,
        maxTempCelsius: 35
    },
    car: { // Thresholds for "really bad weather" that might push towards car over metro
        minPrecipitationPercentForCar: 70, // e.g., >70% chance of heavy rain
        minWindSpeedKmhForCar: 60,         // e.g., >60 km/h strong winds
        minTempCelsiusForCar: -10,         // e.g., < -10°C extreme cold
        maxTempCelsiusForCar: 40           // e.g., > 40°C extreme heat
    }
};

/**
 * Determine recommended transport mode based on weather
 * @param {Object} weatherData - Processed weather data with aggregated conditions
 * @param {Object} config - Optional configuration with custom thresholds
 * @returns {Object} Transport recommendation with mode and reasoning
 */
function getTransportRecommendation(weatherData, config = {}) {
    if (!weatherData) {
        return {
            mode: 'Car/Transit',
            reason: 'Unable to get weather data',
            isBikeSuitable: false,
            details: []
        };
    }

    // Use config thresholds or defaults
    const scooterBikeThresholds = {
        maxPrecipitation: config.ScooterBikeMaxPrecipitation || DEFAULT_THRESHOLDS.scooterBike.maxPrecipitationPercent,
        maxWind: config.ScooterBikeMaxWind || DEFAULT_THRESHOLDS.scooterBike.maxWindSpeedKmh,
        minTemp: config.ScooterBikeMinTemp || DEFAULT_THRESHOLDS.scooterBike.minTempCelsius,
        maxTemp: config.ScooterBikeMaxTemp || DEFAULT_THRESHOLDS.scooterBike.maxTempCelsius
    };

    const carThresholds = {
        minPrecipitationForCar: config.CarMinPrecipitation || DEFAULT_THRESHOLDS.car.minPrecipitationPercentForCar,
        minWindForCar: config.CarMinWind || DEFAULT_THRESHOLDS.car.minWindSpeedKmhForCar,
        minTempForCar: config.CarMinTemp || DEFAULT_THRESHOLDS.car.minTempCelsiusForCar,
        maxTempForCar: config.CarMaxTemp || DEFAULT_THRESHOLDS.car.maxTempCelsiusForCar
    };

    const precipPercent = (weatherData.precipitation_chance || 0) * 100;
    const windSpeed = weatherData.wind_speed || 0;
    const temp = weatherData.temperature_celsius;

    const scooterBikeIssues = [];
    let isScooterBikeSuitable = true;

    // Check scooter/bike suitability based on scooterBikeThresholds
    if (precipPercent >= scooterBikeThresholds.maxPrecipitation) {
        scooterBikeIssues.push(`${precipPercent.toFixed(0)}% chance of rain (scooter/bike threshold: ${scooterBikeThresholds.maxPrecipitation}%)`);
        isScooterBikeSuitable = false;
    }
    if (windSpeed >= scooterBikeThresholds.maxWind) {
        scooterBikeIssues.push(`High winds (${windSpeed.toFixed(1)} km/h, scooter/bike threshold: ${scooterBikeThresholds.maxWind} km/h)`);
        isScooterBikeSuitable = false;
    }
    if (temp !== null && temp !== undefined) {
        if (temp < scooterBikeThresholds.minTemp) {
            scooterBikeIssues.push(`Too cold (${temp.toFixed(1)}°C, scooter/bike minimum: ${scooterBikeThresholds.minTemp}°C)`);
            isScooterBikeSuitable = false;
        } else if (temp > scooterBikeThresholds.maxTemp) {
            scooterBikeIssues.push(`Too hot (${temp.toFixed(1)}°C, scooter/bike maximum: ${scooterBikeThresholds.maxTemp}°C)`);
            isScooterBikeSuitable = false;
        }
    }

    if (isScooterBikeSuitable) {
        const details = [
            `Low precipitation risk (${precipPercent.toFixed(0)}% chance)`,
            `Comfortable wind conditions (${windSpeed.toFixed(1)} km/h)`,
            temp !== null ? `Moderate temperature (${temp.toFixed(1)}°C)` : null
        ].filter(Boolean);

        return {
            mode: 'Scooter/Bike',
            reason: 'Enjoy your ride! Weather conditions are ideal for scooter or bike.',
            isScooterBikeSuitable: true,
            details: details
        };
    } else {
        // Scooter/Bike is not suitable, now decide between Metro and Car
        const carIssues = [];
        let isWeatherReallyBadForMetro = false;

        // Check if weather is "really bad" for metro, suggesting car
        if (precipPercent >= carThresholds.minPrecipitationForCar) {
            carIssues.push(`${precipPercent.toFixed(0)}% chance of heavy rain (car threshold: ${carThresholds.minPrecipitationForCar}%)`);
            isWeatherReallyBadForMetro = true;
        }
        if (windSpeed >= carThresholds.minWindForCar) {
            carIssues.push(`Very high winds (${windSpeed.toFixed(1)} km/h, car threshold: ${carThresholds.minWindForCar} km/h)`);
            isWeatherReallyBadForMetro = true;
        }
        if (temp !== null && temp !== undefined) {
            if (temp < carThresholds.minTempForCar) {
                carIssues.push(`Extreme cold (${temp.toFixed(1)}°C, car minimum: ${carThresholds.minTempForCar}°C)`);
                isWeatherReallyBadForMetro = true;
            } else if (temp > carThresholds.maxTempForCar) {
                carIssues.push(`Extreme heat (${temp.toFixed(1)}°C, car maximum: ${carThresholds.maxTempForCar}°C)`);
                isWeatherReallyBadForMetro = true;
            }
        }

        if (isWeatherReallyBadForMetro) {
            return {
                mode: 'Car',
                reason: 'Extreme weather conditions make other modes unsafe. Car recommended.',
                isScooterBikeSuitable: false,
                details: scooterBikeIssues.concat(carIssues)
            };
        } else {
            return {
                mode: 'Metro/Car',
                reason: `Scooter/Bike not recommended due to: ${scooterBikeIssues.join(', ')}. Consider Metro or Car.`,
                isScooterBikeSuitable: false,
                details: scooterBikeIssues
            };
        }
    }
}

/**
 * Get transport recommendation with emoji and styling
 * @param {Object} weatherData - Processed weather data
 * @param {Object} config - Optional configuration
 * @param {string} userPreferredMode - User's preferred transport mode ('driving', 'transit', 'walking', 'cycling')
 * @returns {Object} Formatted transport recommendation
 */
function getFormattedTransportRecommendation(weatherData, config = {}, userPreferredMode = null) {
    const recommendation = getTransportRecommendation(weatherData, config);
    
    // If user has a preferred transport mode, bias the recommendation
    if (userPreferredMode && recommendation.mode !== 'Car') {
        // If user prefers driving and weather isn't extreme, suggest car
        if (userPreferredMode === 'driving' && recommendation.mode !== 'Car') {
            const carThresholds = {
                minPrecipitationForCar: config.CarMinPrecipitation || DEFAULT_THRESHOLDS.car.minPrecipitationPercentForCar,
                minWindForCar: config.CarMinWind || DEFAULT_THRESHOLDS.car.minWindSpeedKmhForCar,
                minTempForCar: config.CarMinTemp || DEFAULT_THRESHOLDS.car.minTempCelsiusForCar,
                maxTempForCar: config.CarMaxTemp || DEFAULT_THRESHOLDS.car.maxTempCelsiusForCar
            };
            
            const precipPercent = (weatherData.precipitation_chance || 0) * 100;
            const windSpeed = weatherData.wind_speed || 0;
            const temp = weatherData.temperature_celsius;
            
            // If weather conditions are not extreme, prefer user's choice
            const isWeatherExtreme = 
                precipPercent >= carThresholds.minPrecipitationForCar ||
                windSpeed >= carThresholds.minWindForCar ||
                (temp !== null && temp !== undefined && (temp < carThresholds.minTempForCar || temp > carThresholds.maxTempForCar));
            
            if (!isWeatherExtreme) {
                return {
                    ...recommendation,
                    mode: 'Car',
                    reason: `Based on your preference for driving and current weather conditions.`,
                    emoji: '🚗',
                    formattedMode: '🚗 Car',
                    summary: 'Car - Your preferred transport mode',
                    isUserPreference: true
                };
            }
        }
        
        // If user prefers transit/walking/cycling, slightly bias towards their preference
        if (userPreferredMode !== 'driving' && recommendation.mode !== 'Car') {
            const modeMap = {
                'transit': 'Metro/Car',
                'walking': 'Metro/Car', // Walking not always practical for commutes
                'cycling': 'Scooter/Bike'
            };
            
            const preferredRecommendation = modeMap[userPreferredMode] || recommendation.mode;
            return {
                ...recommendation,
                mode: preferredRecommendation,
                reason: `Considering your preference for ${userPreferredMode} and current weather.`,
                emoji: recommendation.emoji,
                formattedMode: recommendation.formattedMode,
                summary: `${preferredRecommendation} - Considering your preferences`,
                isUserPreference: true
            };
        }
    }
    
    const modeEmojis = {
        'Scooter/Bike': '🛵🚴',
        'Metro/Car': '🚇🚗',
        'Car': '🚗'
    };

    return {
        ...recommendation,
        emoji: modeEmojis[recommendation.mode] || '🚗',
        formattedMode: `${modeEmojis[recommendation.mode] || '🚗'} ${recommendation.mode}`,
        summary: `${recommendation.mode} - ${recommendation.reason}`,
        isUserPreference: false
    };
}

/**
 * Compare transport suitability across multiple time slots
 * @param {Array<Object>} timeSlots - Array of {time, weatherData} objects
 * @param {Object} config - Optional configuration
 * @param {string} userPreferredMode - User's preferred transport mode
 * @returns {Array<Object>} Array of time slots with transport recommendations
 */
function getTransportRecommendationsForTimeSlots(timeSlots, config = {}, userPreferredMode = null) {
    return timeSlots.map(slot => {
        const recommendation = getFormattedTransportRecommendation(slot.weatherData, config, userPreferredMode);
        return {
            ...slot,
            transport: recommendation
        };
    });
}

module.exports = {
    getTransportRecommendation,
    getFormattedTransportRecommendation,
    getTransportRecommendationsForTimeSlots,
    DEFAULT_THRESHOLDS
};
