/**
 * Directions Service Module
 * 
 * Handles Google Directions API integration to get routes
 * and sample points along the route for weather checking
 */

const axios = require('axios');

const GOOGLE_DIRECTIONS_API_BASE_URL = 'https://maps.googleapis.com/maps/api/directions/json';

/**
 * Get route from Google Directions API
 * @param {number} originLat - Origin latitude
 * @param {number} originLng - Origin longitude
 * @param {number} destLat - Destination latitude
 * @param {number} destLng - Destination longitude
 * @param {string} apiKey - Google Maps API key
 * @param {string} [departureTime='now'] - Optional departure time (e.g., 'now' or a Unix timestamp)
 * @returns {Promise<Object>} Route information including polyline and traffic-aware duration
 */
async function getRoute(originLat, originLng, destLat, destLng, apiKey, departureTime = 'now') {
    try {
        console.log(`🗺️  Fetching route from (${originLat}, ${originLng}) to (${destLat}, ${destLng}) with departure time: ${departureTime}`);
        
        const response = await axios.get(GOOGLE_DIRECTIONS_API_BASE_URL, {
            params: {
                origin: `${originLat},${originLng}`,
                destination: `${destLat},${destLng}`,
                mode: 'driving', // Can be changed to bicycling, walking, transit
                key: apiKey,
                departure_time: departureTime // Enable traffic-aware routing
            }
        });

        if (response.data.status !== 'OK') {
            throw new Error(`Directions API error: ${response.data.status} - ${response.data.error_message || 'Unknown error'}`);
        }

        if (!response.data.routes || response.data.routes.length === 0) {
            throw new Error('No routes found between origin and destination');
        }

        const route = response.data.routes[0];
        const leg = route.legs[0];
        console.log('✅ Route fetched successfully');
        
        return {
            polyline: route.overview_polyline.points,
            distance: leg.distance,
            duration: leg.duration,
            durationInTraffic: leg.duration_in_traffic || leg.duration, // Use duration_in_traffic if available
            startAddress: leg.start_address,
            endAddress: leg.end_address
        };

    } catch (error) {
        console.error('❌ Error fetching route from Directions API:', error.message);
        if (error.response) {
            console.error('📄 API response:', error.response.data);
        }
        throw error;
    }
}

/**
 * Decode Google Maps polyline to array of coordinates
 * @param {string} encoded - Encoded polyline string
 * @returns {Array<Object>} Array of {lat, lng} objects
 */
function decodePolyline(encoded) {
    const points = [];
    let index = 0;
    let lat = 0;
    let lng = 0;

    while (index < encoded.length) {
        let shift = 0;
        let result = 0;
        let byte;

        do {
            byte = encoded.charCodeAt(index++) - 63;
            result |= (byte & 0x1f) << shift;
            shift += 5;
        } while (byte >= 0x20);

        const deltaLat = ((result & 1) ? ~(result >> 1) : (result >> 1));
        lat += deltaLat;

        shift = 0;
        result = 0;

        do {
            byte = encoded.charCodeAt(index++) - 63;
            result |= (byte & 0x1f) << shift;
            shift += 5;
        } while (byte >= 0x20);

        const deltaLng = ((result & 1) ? ~(result >> 1) : (result >> 1));
        lng += deltaLng;

        points.push({
            lat: lat / 1e5,
            lng: lng / 1e5
        });
    }

    return points;
}

/**
 * Sample N points evenly along a route
 * @param {string} polyline - Encoded polyline from Directions API
 * @param {number} numPoints - Number of points to sample (default: 5)
 * @returns {Array<Object>} Array of sampled coordinates {lat, lng}
 */
function samplePointsAlongRoute(polyline, numPoints = 5) {
    const allPoints = decodePolyline(polyline);
    
    if (allPoints.length === 0) {
        console.error('❌ No points decoded from polyline');
        return [];
    }

    console.log(`📍 Total points in route: ${allPoints.length}`);

    // Always include start and end points
    if (numPoints <= 2) {
        return [allPoints[0], allPoints[allPoints.length - 1]];
    }

    const sampledPoints = [];
    const interval = (allPoints.length - 1) / (numPoints - 1);

    for (let i = 0; i < numPoints; i++) {
        const index = Math.round(i * interval);
        sampledPoints.push(allPoints[index]);
    }

    console.log(`✅ Sampled ${sampledPoints.length} points along route:`);
    sampledPoints.forEach((point, idx) => {
        console.log(`   Point ${idx + 1}: (${point.lat.toFixed(5)}, ${point.lng.toFixed(5)})`);
    });

    return sampledPoints;
}

/**
 * Get sampled points along route for weather checking
 * @param {number} originLat - Origin latitude
 * @param {number} originLng - Origin longitude
 * @param {number} destLat - Destination latitude
 * @param {number} destLng - Destination longitude
 * @param {string} apiKey - Google Maps API key
 * @param {number} numPoints - Number of points to sample (default: 5)
 * @returns {Promise<Object>} Object with route info and sampled points
 */
async function getRouteWeatherPoints(originLat, originLng, destLat, destLng, apiKey, numPoints = 5) {
    try {
        // Get route from Directions API
        const route = await getRoute(originLat, originLng, destLat, destLng, apiKey);
        
        // Sample points along the route
        const sampledPoints = samplePointsAlongRoute(route.polyline, numPoints);

        return {
            route: {
                distance: route.distance.text,
                duration: route.duration.text,
                durationInTraffic: route.durationInTraffic.text, // Add traffic-aware duration
                startAddress: route.startAddress,
                endAddress: route.endAddress
            },
            weatherCheckPoints: sampledPoints
        };

    } catch (error) {
        console.error('❌ Error in getRouteWeatherPoints:', error.message);
        throw error;
    }
}

module.exports = {
    getRoute,
    decodePolyline,
    samplePointsAlongRoute,
    getRouteWeatherPoints
};
