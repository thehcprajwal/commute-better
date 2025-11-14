/**
 * Afternoon Email Template Module
 * 
 * Generates HTML and text content for afternoon commute emails with route-based weather analysis
 */

const { formatValue, formatPercentage, formatTemperature, formatWind, formatHumidity } = require('../utils/formatting');

/**
 * Generate hour-by-hour comparison table HTML
 * @param {Array} timeSlotsWithTransport - Array of time slots with transport recommendations
 * @returns {string} HTML table
 */
function generateHourlyComparisonTable(timeSlotsWithTransport) {
    if (!timeSlotsWithTransport || timeSlotsWithTransport.length === 0) {
        return '<p>No hourly data available</p>';
    }

    const rows = timeSlotsWithTransport.map(slot => {
        const weather = slot.weatherData;
        const transport = slot.transport;
        const precipPercent = ((weather?.precipitation_chance || 0) * 100).toFixed(0);
        const temp = weather?.temperature_celsius?.toFixed(1) || 'N/A';
        const wind = weather?.wind_speed?.toFixed(1) || 'N/A';
        
        // Determine row color based on conditions
        let bgColor = '#f8f9fa';
        if (slot.score < 30) bgColor = '#d4edda'; // Good
        else if (slot.score > 60) bgColor = '#f8d7da'; // Bad

        return `
            <tr style="background-color: ${bgColor};">
                <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;"><strong>${slot.formatted}</strong></td>
                <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${transport.emoji}</td>
                <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${precipPercent}%</td>
                <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${temp}°C</td>
                <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${wind} km/h</td>
                <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${slot.carCommuteDuration || 'N/A'}</td>
            </tr>
        `;
    }).join('');

    return `
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
            <thead>
                <tr style="background-color: #e9ecef;">
                    <th style="padding: 10px; border-bottom: 2px solid #ddd;">Time</th>
                    <th style="padding: 10px; border-bottom: 2px solid #ddd;">Mode</th>
                    <th style="padding: 10px; border-bottom: 2px solid #ddd;">Rain</th>
                    <th style="padding: 10px; border-bottom: 2px solid #ddd;">Temp</th>
                    <th style="padding: 10px; border-bottom: 2px solid #ddd;">Wind</th>
                    <th style="padding: 10px; border-bottom: 2px solid #ddd;">Traffic</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>
    `;
}

/**
 * Generate HTML content for afternoon commute email
 * @param {Object} data - Email data including timeAnalysis, routeInfo, unsubscribeToken
 * @returns {string} HTML email content
 */
function generateAfternoonHTML(data) {
    const { timeAnalysis, routeInfo, unsubscribeToken } = data;
    const { bestTime, worstTime, timeSlotsWithTransport, recommendation } = timeAnalysis;

    const bestTransport = timeSlotsWithTransport?.find(t => t.hour === bestTime?.hour && t.minute === bestTime?.minute)?.transport;
    const worstTransport = timeSlotsWithTransport?.find(t => t.hour === worstTime?.hour && t.minute === worstTime?.minute)?.transport;

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Afternoon Commute Forecast</title>
</head>
<body>
        <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
            <h2 style="color: #2c3e50; text-align: center;">🌆 Good Afternoon! Your Evening Commute Forecast</h2>
            <p style="text-align: center; color: #7f8c8d; margin-top: -10px;">Route-based weather analysis for your journey home</p>
            
            <!-- Route Information -->
            <div style="background-color: white; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <h3 style="color: #3498db; margin-top: 0;">🗺️ Your Route Home</h3>
                <p style="margin: 5px 0;"><strong>Distance:</strong> ${routeInfo.distance}</p>
                <p style="margin: 5px 0;"><strong>Duration:</strong> ${routeInfo.duration}</p>
            ${routeInfo.durationInTraffic ? `<p style="margin: 5px 0;"><strong>Current Traffic Duration:</strong> ${routeInfo.durationInTraffic}</p>` : ''}
                <p style="margin: 5px 0; font-size: 12px; color: #7f8c8d;">Weather checked at 10 points along your route</p>
            </div>
            
            <!-- Car Recommendation Details (if applicable) -->
            ${timeAnalysis.carDepartureTime && (bestTransport?.mode === 'Car' || bestTransport?.mode === 'Metro/Car') ? `
            <div style="background-color: #e7f3ff; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); border-left: 5px solid #007bff;">
                <h3 style="color: #0056b3; margin-top: 0;">🚗 Car Commute Details</h3>
                <p style="margin: 5px 0;"><strong>Suggested Departure Time:</strong> <span style="font-size: 18px; font-weight: bold;">${timeAnalysis.carDepartureTime}</span></p>
                <p style="margin: 5px 0;"><strong>Estimated Commute Time:</strong> ${bestTime?.carCommuteDuration || timeAnalysis.carCommuteDuration}</p>
                <p style="margin: 5px 0; font-size: 14px; color: #0056b3;">(Based on current traffic conditions to arrive around your commute window)</p>
            </div>
            ` : ''}

            <!-- Best Time Recommendation -->
            <div style="background-color: #d4edda; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); border-left: 5px solid #28a745;">
                <h3 style="color: #155724; margin-top: 0;">✅ Best Time to Leave Work</h3>
                <p style="font-size: 24px; font-weight: bold; color: #155724; margin: 10px 0;">${bestTime?.formatted || 'N/A'}</p>
                <p style="margin: 5px 0;"><strong>Recommended Transport:</strong> ${bestTransport?.formattedMode || 'N/A'}</p>
                ${bestTime?.carCommuteDuration && (bestTransport?.mode === 'Car' || bestTransport?.mode === 'Metro/Car') ? `<p style="margin: 5px 0;"><strong>Estimated Traffic Duration:</strong> ${bestTime.carCommuteDuration}</p>` : ''}
                <p style="margin: 5px 0; font-size: 14px; color: #155724;">${bestTransport?.reason || ''}</p>
                <div style="margin-top: 10px; padding: 10px; background-color: white; border-radius: 5px;">
                    <strong>Conditions:</strong>
                    <ul style="margin: 5px 0; padding-left: 20px;">
                        ${bestTransport?.details?.map(d => `<li>${d}</li>`).join('') || '<li>Data not available</li>'}
                    </ul>
                </div>
            </div>
            
            <!-- Worst Time Warning -->
            <div style="background-color: #f8d7da; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); border-left: 5px solid #dc3545;">
                <h3 style="color: #721c24; margin-top: 0;">❌ Time to Avoid</h3>
                <p style="font-size: 24px; font-weight: bold; color: #721c24; margin: 10px 0;">${worstTime?.formatted || 'N/A'}</p>
                <p style="margin: 5px 0;"><strong>Recommended Transport:</strong> ${worstTransport?.formattedMode || 'N/A'}</p>
                ${worstTime?.carCommuteDuration && (worstTransport?.mode === 'Car' || worstTransport?.mode === 'Metro/Car') ? `<p style="margin: 5px 0;"><strong>Estimated Traffic Duration:</strong> ${worstTime.carCommuteDuration}</p>` : ''}
                <p style="margin: 5px 0; font-size: 14px; color: #721c24;">${worstTransport?.reason || ''}</p>
                <div style="margin-top: 10px; padding: 10px; background-color: white; border-radius: 5px;">
                    <strong>Conditions:</strong>
                    <ul style="margin: 5px 0; padding-left: 20px;">
                        ${worstTransport?.details?.map(d => `<li>${d}</li>`).join('') || '<li>Data not available</li>'}
                    </ul>
                </div>
            </div>
            
            <!-- Recommendation Summary -->
            <div style="background-color: white; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <h3 style="color: #3498db; margin-top: 0;">💡 Our Recommendation</h3>
                <p style="font-size: 16px; color: #2c3e50;">${recommendation}</p>
            </div>
            
            <!-- Hour-by-Hour Comparison -->
            <div style="background-color: white; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <h3 style="color: #3498db; margin-top: 0;">📊 Hour-by-Hour Comparison</h3>
                <p style="font-size: 14px; color: #7f8c8d; margin-bottom: 15px;">Weather conditions across your route for each departure time</p>
                ${generateHourlyComparisonTable(timeSlotsWithTransport)}
                <div style="margin-top: 15px; padding: 10px; background-color: #f8f9fa; border-radius: 5px;">
                    <p style="font-size: 12px; color: #6c757d; margin: 5px 0;"><span style="background-color: #d4edda; padding: 2px 8px; border-radius: 3px;">Green</span> = Good conditions</p>
                    <p style="font-size: 12px; color: #6c757d; margin: 5px 0;"><span style="background-color: #f8f9fa; padding: 2px 8px; border-radius: 3px; border: 1px solid #ddd;">Gray</span> = Moderate conditions</p>
                    <p style="font-size: 12px; color: #6c757d; margin: 5px 0;"><span style="background-color: #f8d7da; padding: 2px 8px; border-radius: 3px;">Red</span> = Poor conditions</p>
                </div>
            </div>
            
            <!-- Transport Mode Legend -->
            <div style="background-color: white; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <h3 style="color: #3498db; margin-top: 0;">🚦 Transport Mode Guide</h3>
                <p style="margin: 5px 0;"><strong>🛵🚴 Scooter/Bike:</strong> Best weather for scooter or bike (low rain, comfortable wind & temperature)</p>
                <p style="margin: 5px 0;"><strong>🚇🚗 Metro/Car:</strong> Recommended when weather is not suitable for scooter/bike, but not extremely bad</p>
                <p style="margin: 5px 0;"><strong>🚗 Car:</strong> Recommended when weather is very bad for other modes</p>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding: 20px; background-color: #ecf0f1; border-radius: 10px;">
                <p style="margin: 0; color: #7f8c8d;">Have a safe journey home! 🏡✨</p>
                <p style="margin: 5px 0 0 0; color: #95a5a6; font-size: 12px;">Your Smart Commute Advisor</p>
            </div>
            
            ${unsubscribeToken ? `
            <div style="text-align: center; margin-top: 20px; padding: 15px; border-top: 1px solid #ddd;">
                <p style="margin: 0; color: #95a5a6; font-size: 11px;">
                    You're receiving this email because you subscribed to WeatherWise commute forecasts.
                </p>
                <p style="margin: 5px 0 0 0;">
                    <a href="${process.env.APP_BASE_URL || 'https://commute-better.vercel.app'}/api/unsubscribe?token=${unsubscribeToken}" 
                       style="color: #95a5a6; font-size: 11px; text-decoration: underline;">
                        Unsubscribe from future emails
                    </a>
                </p>
            </div>
            ` : ''}
        </div>
</body>
</html>
    `;
}

/**
 * Generate plain text content for afternoon commute email
 * @param {Object} data - Email data including timeAnalysis, routeInfo
 * @returns {string} Plain text email content
 */
function generateAfternoonText(data) {
    const { timeAnalysis, routeInfo, unsubscribeToken } = data;
    const { bestTime, worstTime, timeSlotsWithTransport, recommendation } = timeAnalysis;

    const bestTransport = timeSlotsWithTransport?.find(t => t.hour === bestTime?.hour && t.minute === bestTime?.minute)?.transport;
    const worstTransport = timeSlotsWithTransport?.find(t => t.hour === worstTime?.hour && t.minute === worstTime?.minute)?.transport;

    let text = `GOOD AFTERNOON! YOUR EVENING COMMUTE FORECAST\n\n`;
    text += `YOUR ROUTE HOME\n`;
    text += `Distance: ${routeInfo.distance}\n`;
    if (routeInfo.durationInTraffic) {
        text += `Current Traffic Duration: ${routeInfo.durationInTraffic}\n`;
    }
    text += `Weather checked at 10 points along your route\n\n`;
    
    text += `BEST TIME TO LEAVE WORK: ${bestTime?.formatted || 'N/A'}\n`;
    text += `Recommended Transport: ${bestTransport?.mode || 'N/A'}\n`;
    if (bestTime?.carCommuteDuration && (bestTransport?.mode === 'Car' || bestTransport?.mode === 'Metro/Car')) {
        text += `Estimated Traffic Duration: ${bestTime.carCommuteDuration}\n`;
    }
    text += `${bestTransport?.reason || ''}\n\n`;

    if (timeAnalysis.carDepartureTime && (bestTransport?.mode === 'Car' || bestTransport?.mode === 'Metro/Car')) {
        text += `CAR COMMUTE DETAILS\n`;
        text += `Suggested Departure Time: ${timeAnalysis.carDepartureTime}\n`;
        text += `Estimated Commute Time: ${timeAnalysis.carCommuteDuration}\n`;
        text += `(Based on current traffic conditions to arrive around your commute window)\n\n`;
    }
    
    text += `TIME TO AVOID: ${worstTime?.formatted || 'N/A'}\n`;
    text += `Transport: ${worstTransport?.mode || 'N/A'}\n`;
    if (worstTime?.carCommuteDuration && (worstTransport?.mode === 'Car' || worstTransport?.mode === 'Metro/Car')) {
        text += `Estimated Traffic Duration: ${worstTime.carCommuteDuration}\n`;
    }
    text += `${worstTransport?.reason || ''}\n\n`;
    
    text += `RECOMMENDATION\n`;
    text += `${recommendation}\n\n`;
    
    text += `HOUR-BY-HOUR BREAKDOWN\n`;
    timeSlotsWithTransport.forEach(slot => {
        const weather = slot.weatherData;
        const precipPercent = ((weather?.precipitation_chance || 0) * 100).toFixed(0);
        const trafficDuration = slot.carCommuteDuration || 'N/A';
        text += `${slot.formatted} - ${slot.transport.mode} - Rain: ${precipPercent}% - Temp: ${weather?.temperature_celsius?.toFixed(1)}°C - Traffic: ${trafficDuration}\n`;
    });
    
    text += `\nTRANSPORT MODE GUIDE\n`;
    text += `🛵🚴 Scooter/Bike: Best weather for scooter or bike (low rain, comfortable wind & temperature)\n`;
    text += `🚇🚗 Metro/Car: Recommended when weather is not suitable for scooter/bike, but not extremely bad\n`;
    text += `🚗 Car: Recommended when weather is very bad for other modes\n\n`;

    text += `Have a safe journey home!`;
    
    // Add unsubscribe link in text version
    if (unsubscribeToken) {
        const unsubscribeUrl = `${process.env.APP_BASE_URL || 'https://commute-better.vercel.app'}/api/unsubscribe?token=${unsubscribeToken}`;
        text += `\n\n---\nYou're receiving this email because you subscribed to WeatherWise commute forecasts.\nUnsubscribe: ${unsubscribeUrl}`;
    }
    
    return text;
}

/**
 * Generate complete afternoon email (subject, HTML, and text)
 * @param {Object} data - Email data
 * @returns {Object} Email content with subject, htmlContent, textContent
 */
function generateAfternoonEmail(data) {
    const { timeAnalysis } = data;
    const bestTransport = timeAnalysis.timeSlotsWithTransport?.[0]?.transport;
    
    return {
        subject: `🌆 Evening Commute: Leave at ${timeAnalysis.bestTime?.formatted || 'Plan Ahead'} - ${bestTransport?.mode || 'Plan Ahead'}`,
        htmlContent: generateAfternoonHTML(data),
        textContent: generateAfternoonText(data)
    };
}

module.exports = {
    generateAfternoonEmail,
    generateAfternoonHTML,
    generateAfternoonText
};
