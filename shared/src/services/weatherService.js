/**
 * Weather Service Module
 * 
 * Handles all interactions with the Google Weather API
 * and processes weather data for decision making
 */

const axios = require("axios");
const { calculateSunriseSunset, calculateMoonPhase } = require('../utils/astronomical');

const GOOGLE_WEATHER_API_BASE_URL = "https://weather.googleapis.com/v1/forecast/hours:lookup";

/**
 * Fetch hourly weather forecast from Google Weather API
 * @param {number} latitude - Location latitude
 * @param {number} longitude - Location longitude
 * @param {string} apiKey - Google Weather API key
 * @param {number} hours - Number of hours to forecast (default: 24)
 * @returns {Promise<Array>} Array of hourly forecast objects
 */
async function getHourlyForecast(latitude, longitude, apiKey, hours = 24) {
    try {
        console.log(`🌤️  Fetching weather data for coordinates: ${latitude}, ${longitude}`);
        const response = await axios.get(GOOGLE_WEATHER_API_BASE_URL, {
            params: {
                key: apiKey,
                'location.latitude': latitude,
                'location.longitude': longitude,
                hours: hours,
            },
        });
        console.log("✅ Google Weather API call successful");
        return response.data.forecastHours;
    } catch (error) {
        console.error("❌ Error fetching hourly weather data from Google Weather API:", error);
        if (error.response) {
            console.error("📄 API response:", error.response.data);
            if (error.response.status === 401 || error.response.status === 403) {
                console.error("💡 Please check your Google Weather API key in Parameter Store");
            }
        }
        throw error;
    }
}

/**
 * Process weather data for morning commute
 * @param {Array} hourlyForecasts - Array of hourly forecast objects
 * @param {number} commuteWindowHours - Number of hours in the commute window
 * @param {number} latitude - Location latitude for sun/moon calculations
 * @param {number} longitude - Location longitude for sun/moon calculations
 * @returns {Object} Processed weather data with averages and calculations
 */
function processMorningWeather(hourlyForecasts, commuteWindowHours, latitude = 34.0522, longitude = -118.2437) {
    if (!hourlyForecasts || hourlyForecasts.length === 0) {
        console.log("❌ No hourly forecasts provided");
        return null;
    }

    console.log(`🔍 Processing ${hourlyForecasts.length} hourly forecasts for ${commuteWindowHours} hour window`);

    const now = new Date();
    const relevantForecasts = [];

    // Filter forecasts within the commute window
    for (let i = 0; i < hourlyForecasts.length; i++) {
        const forecastTime = new Date(hourlyForecasts[i].interval.startTime);
        console.log(`⏰ Forecast ${i}: ${forecastTime.toISOString()} (Hour: ${forecastTime.getHours()})`);
        
        if (forecastTime.getHours() >= now.getHours() && forecastTime.getHours() < (now.getHours() + commuteWindowHours)) {
            relevantForecasts.push(hourlyForecasts[i]);
            console.log(`✅ Included forecast ${i} in commute window`);
        }
    }

    // If no forecasts in the exact window, use the first few forecasts
    if (relevantForecasts.length === 0 && hourlyForecasts.length > 0) {
        console.log(`⚠️  No forecasts in time window, using first ${Math.min(3, hourlyForecasts.length)} forecasts`);
        relevantForecasts.push(...hourlyForecasts.slice(0, Math.min(3, hourlyForecasts.length)));
    }

    if (relevantForecasts.length === 0) {
        console.log("❌ No relevant forecasts found");
        return null;
    }

    // Extract and aggregate weather metrics
    let totalPrecipitationProbability = 0;
    let maxWindSpeed = 0;
    let totalTemperature = 0;
    let validPrecipitationCount = 0;
    let validWindCount = 0;
    let validTemperatureCount = 0;
    let totalHumidity = 0;
    let validHumidityCount = 0;
    let minTemp = null;
    let maxTemp = null;
    let windDirection = '';

    relevantForecasts.forEach((hourData, index) => {
        console.log(`🔍 Processing forecast ${index}:`);
        
        // Precipitation
        if (hourData.precipitation?.probability?.percent !== undefined) {
            const precipPercent = hourData.precipitation.probability.percent;
            totalPrecipitationProbability += precipPercent;
            validPrecipitationCount++;
            console.log(`   💧 Precipitation: ${precipPercent}%`);
        }
        
        // Wind
        if (hourData.wind?.speed?.value !== undefined) {
            const windSpeed = hourData.wind.speed.value;
            maxWindSpeed = Math.max(maxWindSpeed, windSpeed);
            validWindCount++;
            console.log(`   💨 Wind: ${windSpeed} km/h`);
            
            if (hourData.wind.direction?.cardinal) {
                windDirection = hourData.wind.direction.cardinal;
                console.log(`   🧭 Wind Direction: ${windDirection}`);
            }
        }
        
        // Temperature
        if (hourData.temperature?.degrees !== undefined) {
            const temp = hourData.temperature.degrees;
            totalTemperature += temp;
            validTemperatureCount++;
            minTemp = minTemp === null ? temp : Math.min(minTemp, temp);
            maxTemp = maxTemp === null ? temp : Math.max(maxTemp, temp);
            console.log(`   🌡️  Temperature: ${temp}°C`);
        }
        
        // Humidity
        if (hourData.relativeHumidity !== undefined) {
            totalHumidity += hourData.relativeHumidity;
            validHumidityCount++;
            console.log(`   💦 Humidity: ${hourData.relativeHumidity}%`);
        }
    });

    const averagePrecipitationProbability = validPrecipitationCount > 0 ? totalPrecipitationProbability / validPrecipitationCount : 0;
    const averageTemperature = validTemperatureCount > 0 ? totalTemperature / validTemperatureCount : null;
    const averageHumidity = validHumidityCount > 0 ? totalHumidity / validHumidityCount : null;

    // Calculate sunrise/sunset times and moon phase
    const today = new Date();
    const sunriseSunset = calculateSunriseSunset(latitude, longitude, today);
    const moonPhase = calculateMoonPhase(today);

    console.log(`📊 Summary: ${relevantForecasts.length} forecasts processed`);
    console.log(`   💧 Avg Precipitation: ${averagePrecipitationProbability}%`);
    console.log(`   💨 Max Wind: ${maxWindSpeed} km/h ${windDirection}`);
    console.log(`   🌡️  Avg Temperature: ${averageTemperature}°C`);
    console.log(`   💦 Avg Humidity: ${averageHumidity}%`);
    console.log(`   🌅 Sunrise: ${sunriseSunset.sunrise}`);
    console.log(`   🌇 Sunset: ${sunriseSunset.sunset}`);
    console.log(`   🌕 Moon: ${moonPhase.phase} ${moonPhase.emoji}`);

    return {
        precipitation_chance: averagePrecipitationProbability / 100, // Convert to decimal
        wind_speed: maxWindSpeed,
        wind_direction: windDirection,
        temperature_celsius: averageTemperature,
        temp_min: minTemp,
        temp_max: maxTemp,
        humidity: averageHumidity,
        sunrise: sunriseSunset.sunrise,
        sunset: sunriseSunset.sunset,
        moon_phase: moonPhase.phase,
        moon_emoji: moonPhase.emoji,
        forecasts_used: relevantForecasts.length
    };
}

/**
 * Process weather data for afternoon commute
 * @param {Array} hourlyForecasts - Array of hourly forecast objects
 * @param {number} commuteWindowStartHour - Start hour of commute window (24-hour format)
 * @param {number} commuteWindowEndHour - End hour of commute window (24-hour format)
 * @returns {Object} Processed weather data with averages
 */
function processAfternoonWeather(hourlyForecasts, commuteWindowStartHour, commuteWindowEndHour) {
    if (!hourlyForecasts || hourlyForecasts.length === 0) {
        console.log("❌ No hourly forecasts provided");
        return null;
    }

    const relevantForecasts = [];

    for (let i = 0; i < hourlyForecasts.length; i++) {
        const forecastTime = new Date(hourlyForecasts[i].interval.startTime);
        // Consider forecasts within the defined afternoon commute window
        if (forecastTime.getHours() >= commuteWindowStartHour && forecastTime.getHours() < commuteWindowEndHour) {
            relevantForecasts.push(hourlyForecasts[i]);
        }
    }

    // If no forecasts in the exact window, use the next few forecasts
    if (relevantForecasts.length === 0 && hourlyForecasts.length > 0) {
        console.log(`⚠️  No forecasts in window, using first ${Math.min(3, hourlyForecasts.length)} forecasts`);
        relevantForecasts.push(...hourlyForecasts.slice(0, Math.min(3, hourlyForecasts.length)));
    }

    if (relevantForecasts.length === 0) {
        console.log("❌ No relevant forecasts found");
        return null;
    }

    // Extract and aggregate weather metrics
    let totalPrecipitationProbability = 0;
    let maxWindSpeed = 0;
    let totalTemperature = 0;
    let validPrecipitationCount = 0;
    let validWindCount = 0;
    let validTemperatureCount = 0;

    relevantForecasts.forEach(hourData => {
        if (hourData.precipitation?.probability?.percent !== undefined) {
            totalPrecipitationProbability += hourData.precipitation.probability.percent;
            validPrecipitationCount++;
        }
        if (hourData.wind?.speed?.value !== undefined) {
            maxWindSpeed = Math.max(maxWindSpeed, hourData.wind.speed.value);
            validWindCount++;
        }
        if (hourData.temperature?.degrees !== undefined) {
            totalTemperature += hourData.temperature.degrees;
            validTemperatureCount++;
        }
    });

    const averagePrecipitationProbability = validPrecipitationCount > 0 ? totalPrecipitationProbability / validPrecipitationCount : 0;
    const averageTemperature = validTemperatureCount > 0 ? totalTemperature / validTemperatureCount : null;

    console.log(`📊 Processed ${relevantForecasts.length} weather forecasts for commute window`);

    return {
        precipitation_chance: averagePrecipitationProbability / 100, // Convert to decimal
        wind_speed: maxWindSpeed,
        temperature_celsius: averageTemperature,
        forecasts_used: relevantForecasts.length
    };
}

/**
 * Fetch weather for multiple points along a route
 * @param {Array<Object>} points - Array of {lat, lng} coordinates
 * @param {string} apiKey - Google Weather API key
 * @param {number} hours - Number of hours to forecast
 * @returns {Promise<Array>} Array of weather data for each point
 */
async function getWeatherForMultiplePoints(points, apiKey, hours = 12) {
    console.log(`🌍 Fetching weather for ${points.length} points along route`);
    
    const weatherPromises = points.map((point, index) => 
        getHourlyForecast(point.lat, point.lng, apiKey, hours)
            .then(data => ({ point, index, data }))
            .catch(error => {
                console.error(`❌ Failed to fetch weather for point ${index}:`, error.message);
                return { point, index, data: null, error: error.message };
            })
    );

    const results = await Promise.all(weatherPromises);
    console.log(`✅ Fetched weather for ${results.filter(r => r.data).length}/${points.length} points`);
    
    return results;
}

/**
 * Extract weather data for a specific hour from forecast
 * @param {Array} hourlyForecasts - Array of hourly forecast objects
 * @param {number} targetHour - Target hour (0-23)
 * @returns {Object|null} Weather data for that hour
 */
function extractWeatherForHour(hourlyForecasts, targetHour) {
    if (!hourlyForecasts || hourlyForecasts.length === 0) {
        return null;
    }

    // Find forecast matching the target hour
    const forecast = hourlyForecasts.find(f => {
        const forecastTime = new Date(f.interval.startTime);
        return forecastTime.getHours() === targetHour;
    });

    if (!forecast) {
        return null;
    }

    return {
        time: new Date(forecast.interval.startTime),
        precipitation_chance: forecast.precipitation?.probability?.percent || 0,
        wind_speed: forecast.wind?.speed?.value || 0,
        wind_direction: forecast.wind?.direction?.cardinal || '',
        temperature_celsius: forecast.temperature?.degrees || null,
        humidity: forecast.relativeHumidity || null,
        conditions: forecast.weatherConditions?.[0] || 'Unknown'
    };
}

/**
 * Aggregate weather across multiple points (take worst conditions)
 * @param {Array} weatherDataPoints - Array of weather data objects
 * @returns {Object} Aggregated weather data with worst conditions
 */
function aggregateRouteWeather(weatherDataPoints) {
    if (!weatherDataPoints || weatherDataPoints.length === 0) {
        console.log('❌ No weather data points to aggregate');
        return null;
    }

    // Filter out null/invalid data
    const validData = weatherDataPoints.filter(d => d !== null && d !== undefined);
    
    if (validData.length === 0) {
        console.log('❌ No valid weather data to aggregate');
        return null;
    }

    console.log(`🔄 Aggregating weather from ${validData.length} points (taking worst conditions)`);

    // Take worst case for each metric
    const maxPrecipitation = Math.max(...validData.map(d => d.precipitation_chance || 0));
    const maxWind = Math.max(...validData.map(d => d.wind_speed || 0));
    
    // Temperature: use average
    const temps = validData.map(d => d.temperature_celsius).filter(t => t !== null);
    const avgTemp = temps.length > 0 ? temps.reduce((a, b) => a + b, 0) / temps.length : null;
    const minTemp = temps.length > 0 ? Math.min(...temps) : null;
    const maxTemp = temps.length > 0 ? Math.max(...temps) : null;

    // Humidity: use average
    const humidities = validData.map(d => d.humidity).filter(h => h !== null);
    const avgHumidity = humidities.length > 0 ? humidities.reduce((a, b) => a + b, 0) / humidities.length : null;

    // Get most common wind direction
    const windDirections = validData.map(d => d.wind_direction).filter(w => w);
    const windDirection = windDirections.length > 0 ? windDirections[0] : '';

    console.log(`📊 Aggregated weather (worst case across route):`);
    console.log(`   💧 Max Precipitation: ${maxPrecipitation}%`);
    console.log(`   💨 Max Wind: ${maxWind} km/h ${windDirection}`);
    console.log(`   🌡️  Temperature: ${avgTemp?.toFixed(1)}°C (${minTemp?.toFixed(1)}-${maxTemp?.toFixed(1)}°C)`);
    console.log(`   💦 Avg Humidity: ${avgHumidity?.toFixed(0)}%`);

    return {
        precipitation_chance: maxPrecipitation / 100, // Convert to decimal
        wind_speed: maxWind,
        wind_direction: windDirection,
        temperature_celsius: avgTemp,
        temp_min: minTemp,
        temp_max: maxTemp,
        humidity: avgHumidity,
        points_analyzed: validData.length
    };
}

/**
 * Get weather for multiple hours along a route
 * @param {Array<Object>} points - Array of {lat, lng} coordinates
 * @param {Array<Object>} targetTimeSlots - Array of {hour, minute} objects to check (e.g., [{hour: 7, minute: 0}, {hour: 7, minute: 30}])
 * @param {string} apiKey - Google Weather API key
 * @returns {Promise<Array>} Array of {hour, minute, weatherData} objects
 */
async function getRouteWeatherForMultipleHours(points, targetTimeSlots, apiKey) {
    console.log(`⏰ Analyzing weather for time slots: ${targetTimeSlots.map(ts => `${ts.hour}:${ts.minute === 0 ? '00' : ts.minute}`).join(', ')}`);
    
    // Determine the maximum hour needed for the forecast
    const maxTargetTime = targetTimeSlots.reduce((max, slot) => {
        const timeInMinutes = slot.hour * 60 + slot.minute;
        return timeInMinutes > max ? timeInMinutes : max;
    }, 0);
    const maxHour = Math.ceil(maxTargetTime / 60);

    const now = new Date();
    const hoursNeeded = Math.max(12, maxHour - now.getHours() + 2); // Fetch enough hours to cover all target slots
    
    const pointsWeatherData = await getWeatherForMultiplePoints(points, apiKey, hoursNeeded);

    // For each target time slot, extract and aggregate weather across all points
    const hourlyAnalysis = targetTimeSlots.map(slot => {
        console.log(`\n📍 Analyzing time slot ${slot.hour}:${slot.minute === 0 ? '00' : slot.minute}`);
        
        // Extract weather for this time slot from each point
        const weatherAtSlot = pointsWeatherData
            .filter(pwd => pwd.data !== null)
            .map(pwd => extractWeatherForTimeSlot(pwd.data, slot.hour, slot.minute))
            .filter(w => w !== null);

        if (weatherAtSlot.length === 0) {
            console.log(`   ⚠️  No weather data available for time slot ${slot.hour}:${slot.minute === 0 ? '00' : slot.minute}`);
            return {
                hour: slot.hour,
                minute: slot.minute,
                time: new Date(now.setHours(slot.hour, slot.minute, 0, 0)),
                weatherData: null,
                dataAvailable: false
            };
        }

        // Aggregate weather across all points for this time slot
        const aggregated = aggregateRouteWeather(weatherAtSlot);

        return {
            hour: slot.hour,
            minute: slot.minute,
            time: weatherAtSlot[0].time,
            weatherData: aggregated,
            dataAvailable: true,
            pointsCovered: weatherAtSlot.length
        };
    });

    return hourlyAnalysis;
}

/**
 * Extract weather data for a specific hour and minute from forecast
 * @param {Array} hourlyForecasts - Array of hourly forecast objects
 * @param {number} targetHour - Target hour (0-23)
 * @param {number} targetMinute - Target minute (0 or 30)
 * @returns {Object|null} Weather data for that time slot
 */
function extractWeatherForTimeSlot(hourlyForecasts, targetHour, targetMinute) {
    if (!hourlyForecasts || hourlyForecasts.length === 0) {
        return null;
    }

    // Find forecast matching the target hour and minute
    const targetTime = new Date();
    targetTime.setHours(targetHour, targetMinute, 0, 0);

    // Google Weather API provides hourly forecasts, so we'll find the closest one
    // For 30-minute granularity, we'll use the forecast for the hour if minute is 0,
    // or the forecast for the next hour if minute is 30 (as a simplification,
    // assuming the hourly forecast covers the first half of the hour)
    let forecast;
    if (targetMinute === 0) {
        forecast = hourlyForecasts.find(f => {
            const forecastTime = new Date(f.interval.startTime);
            return forecastTime.getHours() === targetHour && forecastTime.getMinutes() === 0;
        });
    } else { // targetMinute === 30
        // For 30-minute mark, we can use the forecast for the current hour, or the next hour
        // Let's try to find the forecast for the current hour first
        forecast = hourlyForecasts.find(f => {
            const forecastTime = new Date(f.interval.startTime);
            return forecastTime.getHours() === targetHour && forecastTime.getMinutes() === 0;
        });
        // If not found, or if we want to be more precise for the latter half of the hour,
        // we might consider the next hour's forecast. For now, we'll stick to the current hour's forecast.
    }


    if (!forecast) {
        return null;
    }

    return {
        time: new Date(forecast.interval.startTime),
        precipitation_chance: forecast.precipitation?.probability?.percent || 0,
        wind_speed: forecast.wind?.speed?.value || 0,
        wind_direction: forecast.wind?.direction?.cardinal || '',
        temperature_celsius: forecast.temperature?.degrees || null,
        humidity: forecast.relativeHumidity || null,
        conditions: forecast.weatherConditions?.[0] || 'Unknown'
    };
}

module.exports = {
    getHourlyForecast,
    processMorningWeather,
    processAfternoonWeather,
    getWeatherForMultiplePoints,
    extractWeatherForTimeSlot, // Updated export
    aggregateRouteWeather,
    getRouteWeatherForMultipleHours
};
