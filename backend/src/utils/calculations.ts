/**
 * Professional Fitness Calculation Suite
 */

import polyline from '@mapbox/polyline';

// Earth Radius in Kilometers
const EARTH_RADIUS = 6371;


export interface GpsSample {
    lat: number;
    lng: number;
    // You can add hr, alt, etc., if needed later
}

/**
 * Calculates distance in km between two GPS coordinates using the Haversine formula.
 */
export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const toRad = (val: number) => (val * Math.PI) / 180;
    
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS * c;
};

/**
 * Calculates Pace (seconds per km) based on distance (km) and time (seconds).
 */
export const calculatePace = (distanceKm: number, durationSeconds: number): number => {
    if (distanceKm <= 0) return 0;
    return durationSeconds / distanceKm;
};

/**
 * Estimates active calories burned using the Keytel (1986) formula.
 * Used for activity intensity modeling.
 */
export const calculateCaloriesBurned = (
    avgHr: number,
    weightKg: number,
    age: number,
    durationMinutes: number,
    sex: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY' = 'MALE'
): number => {
    let calories = 0;

    if (sex === 'FEMALE') {
        calories = ((age * 0.074) - (weightKg * 0.05741) + (avgHr * 0.4472) - 20.4022) * durationMinutes / 4.184;
    } else {
        calories = ((age * 0.2017) + (weightKg * 0.09036) + (avgHr * 0.6309) - 55.0969) * durationMinutes / 4.184;
    }

    return Math.max(Math.round(calories), 0);
};

/**
 * Encodes an array of coordinate objects into a Google/Mapbox Polyline string.
 * Use this to populate the 'route_polyline' column in the activities table.
 */
export const generatePolyline = (samples: GpsSample[]): string => {
    // Map to [lat, lng] array format expected by polyline
    const points = samples.map(s => [s.lat, s.lng]);
    return polyline.encode(points as any);
};

/**
 * Calculates Heart Rate Zone thresholds based on Max HR.
 */
export const calculateHeartRateZones = (maxHr: number) => {
    return {
        zone1: { name: 'Warm Up', min: Math.round(maxHr * 0.50), max: Math.round(maxHr * 0.59) },
        zone2: { name: 'Fat Burn', min: Math.round(maxHr * 0.60), max: Math.round(maxHr * 0.69) },
        zone3: { name: 'Aerobic', min: Math.round(maxHr * 0.70), max: Math.round(maxHr * 0.79) },
        zone4: { name: 'Anaerobic', min: Math.round(maxHr * 0.80), max: Math.round(maxHr * 0.89) },
        zone5: { name: 'VO2 Max', min: Math.round(maxHr * 0.90), max: maxHr }
    };
};