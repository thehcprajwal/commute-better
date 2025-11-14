/**
 * Subscription Repository
 * 
 * Handles all Firestore operations for user subscriptions
 * Follows Repository Pattern for clean data access layer
 */

const admin = require('firebase-admin');
const { v4: uuidv4 } = require('uuid');

let firestoreInstance = null;

/**
 * Initialize Firestore with service account credentials
 * @param {Object} serviceAccount - Firebase service account JSON
 * @returns {Object} Firestore instance
 */
function initializeFirestore(serviceAccount) {
    if (firestoreInstance) {
        return firestoreInstance;
    }

    try {
        // Initialize Firebase Admin if not already initialized
        if (!admin.apps.length) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
        }

        firestoreInstance = admin.firestore();
        console.log('✅ Firestore initialized successfully');
        return firestoreInstance;
    } catch (error) {
        console.error('❌ Failed to initialize Firestore:', error);
        throw new Error(`Firestore initialization failed: ${error.message}`);
    }
}

/**
 * Get Firestore instance (must be initialized first)
 */
function getFirestore() {
    if (!firestoreInstance) {
        throw new Error('Firestore not initialized. Call initializeFirestore() first.');
    }
    return firestoreInstance;
}

/**
 * Parse coordinates string to object
 * @param {string} coordString - "latitude, longitude"
 * @returns {Object} { latitude: number, longitude: number }
 */
function parseCoordinates(coordString) {
    const [lat, lng] = coordString.split(',').map(s => parseFloat(s.trim()));
    return { latitude: lat, longitude: lng };
}

/**
 * Add hours to a time string (HH:MM format)
 * @param {string} timeStr - Time in "HH:MM" format
 * @param {number} hours - Hours to add
 * @returns {string} New time in "HH:MM" format
 */
function addHoursToTime(timeStr, hours) {
    const [hoursStr, minutesStr] = timeStr.split(':');
    const totalMinutes = parseInt(hoursStr) * 60 + parseInt(minutesStr) + hours * 60;
    const newHours = Math.floor(totalMinutes / 60) % 24;
    const newMinutes = totalMinutes % 60;
    return `${newHours.toString().padStart(2, '0')}:${newMinutes.toString().padStart(2, '0')}`;
}

/**
 * Create or update a subscription
 * @param {string} email - User email
 * @param {string} homeCoords - Home coordinates "lat, lng"
 * @param {string} workCoords - Work coordinates "lat, lng"
 * @param {string} departureTime - Preferred departure time (optional)
 * @param {string} transportMode - Preferred transport mode (optional)
 * @returns {Promise<Object>} Created/updated subscription data
 */
async function createSubscription(email, homeCoords, workCoords, departureTime, transportMode) {
    const db = getFirestore();
    const unsubscribeToken = uuidv4();
    
    // Set default preferences or use provided ones
    const morningTime = departureTime || '06:00';
    const afternoonTime = departureTime ? addHoursToTime(departureTime, 8) : '14:00'; // Afternoon is typically 8 hours later
    
    const subscriptionData = {
        email: email.toLowerCase(),
        homeCoordinates: parseCoordinates(homeCoords),
        workCoordinates: parseCoordinates(workCoords),
        subscribedAt: admin.firestore.FieldValue.serverTimestamp(),
        subscriptionType: 'both', // Both morning and afternoon
        status: 'active',
        unsubscribeToken: unsubscribeToken,
        lastEmailSent: null,
        preferences: {
            morningTime: morningTime,
            afternoonTime: afternoonTime,
            transportMode: transportMode || 'driving'
        }
    };

    try {
        // Use email as document ID (prevents duplicates, easy lookup)
        const docRef = db.collection('subscriptions').doc(email.toLowerCase());
        await docRef.set(subscriptionData, { merge: true });

        console.log(`✅ Subscription created/updated for: ${email}`);
        
        // Return data with generated token
        return {
            ...subscriptionData,
            subscribedAt: new Date() // For immediate use
        };
    } catch (error) {
        console.error(`❌ Failed to create subscription for ${email}:`, error);
        throw new Error(`Failed to create subscription: ${error.message}`);
    }
}

/**
 * Get a subscription by email
 * @param {string} email - User email
 * @returns {Promise<Object|null>} Subscription data or null if not found
 */
async function getSubscriptionByEmail(email) {
    const db = getFirestore();
    
    try {
        const docRef = db.collection('subscriptions').doc(email.toLowerCase());
        const doc = await docRef.get();

        if (!doc.exists) {
            console.log(`ℹ️ No subscription found for: ${email}`);
            return null;
        }

        return { id: doc.id, ...doc.data() };
    } catch (error) {
        console.error(`❌ Failed to fetch subscription for ${email}:`, error);
        throw new Error(`Failed to fetch subscription: ${error.message}`);
    }
}

/**
 * Get a subscription by unsubscribe token
 * @param {string} token - Unsubscribe token
 * @returns {Promise<Object|null>} Subscription data or null if not found
 */
async function getSubscriptionByToken(token) {
    const db = getFirestore();
    
    try {
        const snapshot = await db.collection('subscriptions')
            .where('unsubscribeToken', '==', token)
            .limit(1)
            .get();

        if (snapshot.empty) {
            console.log(`ℹ️ No subscription found for token: ${token}`);
            return null;
        }

        const doc = snapshot.docs[0];
        return { id: doc.id, ...doc.data() };
    } catch (error) {
        console.error(`❌ Failed to fetch subscription by token:`, error);
        throw new Error(`Failed to fetch subscription: ${error.message}`);
    }
}

/**
 * Get all active subscriptions
 * @returns {Promise<Array>} Array of active subscriptions
 */
async function getAllActiveSubscriptions() {
    const db = getFirestore();
    
    try {
        const snapshot = await db.collection('subscriptions')
            .where('status', '==', 'active')
            .get();

        if (snapshot.empty) {
            console.log('ℹ️ No active subscriptions found');
            return [];
        }

        const subscriptions = [];
        snapshot.forEach(doc => {
            subscriptions.push({ id: doc.id, ...doc.data() });
        });

        console.log(`✅ Found ${subscriptions.length} active subscriptions`);
        return subscriptions;
    } catch (error) {
        console.error('❌ Failed to fetch active subscriptions:', error);
        throw new Error(`Failed to fetch subscriptions: ${error.message}`);
    }
}

/**
 * Delete a subscription (hard delete)
 * @param {string} email - User email
 * @returns {Promise<boolean>} True if deleted, false if not found
 */
async function deleteSubscription(email) {
    const db = getFirestore();
    
    try {
        const docRef = db.collection('subscriptions').doc(email.toLowerCase());
        const doc = await docRef.get();

        if (!doc.exists) {
            console.log(`ℹ️ No subscription to delete for: ${email}`);
            return false;
        }

        await docRef.delete();
        console.log(`✅ Subscription deleted for: ${email}`);
        return true;
    } catch (error) {
        console.error(`❌ Failed to delete subscription for ${email}:`, error);
        throw new Error(`Failed to delete subscription: ${error.message}`);
    }
}

/**
 * Update last email sent timestamp
 * @param {string} email - User email
 * @param {string} emailType - 'morning' or 'afternoon'
 * @returns {Promise<boolean>} True if updated
 */
async function updateLastEmailSent(email, emailType = 'morning') {
    const db = getFirestore();
    
    try {
        const docRef = db.collection('subscriptions').doc(email.toLowerCase());
        await docRef.update({
            lastEmailSent: admin.firestore.FieldValue.serverTimestamp(),
            [`lastEmailSent_${emailType}`]: admin.firestore.FieldValue.serverTimestamp()
        });

        console.log(`✅ Updated lastEmailSent for: ${email} (${emailType})`);
        return true;
    } catch (error) {
        console.error(`❌ Failed to update lastEmailSent for ${email}:`, error);
        // Don't throw - this is not critical
        return false;
    }
}

/**
 * Get subscription count (for analytics)
 * @returns {Promise<number>} Total active subscriptions
 */
async function getSubscriptionCount() {
    const db = getFirestore();
    
    try {
        const snapshot = await db.collection('subscriptions')
            .where('status', '==', 'active')
            .count()
            .get();

        const count = snapshot.data().count;
        console.log(`📊 Total active subscriptions: ${count}`);
        return count;
    } catch (error) {
        console.error('❌ Failed to get subscription count:', error);
        return 0;
    }
}

module.exports = {
    initializeFirestore,
    getFirestore,
    createSubscription,
    getSubscriptionByEmail,
    getSubscriptionByToken,
    getAllActiveSubscriptions,
    deleteSubscription,
    updateLastEmailSent,
    getSubscriptionCount
};


