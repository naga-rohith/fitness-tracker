import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoutePoint } from '@/types/activity.types';

/**
 * Hook around `navigator.geolocation.watchPosition` that:
 *   - Tracks the latest position + the full route in component state.
 *   - Buffers points and flushes them via `onFlush(batch)` every `flushIntervalMs`.
 *   - Surfaces permission / unavailability errors as plain strings.
 *
 * The "buffer + flush" pattern is what makes the recorder resilient to a
 * temporary network loss: the user keeps recording locally, and only the
 * last partial batch is at risk if their connection drops.
 */
export interface UseGeoTrackerOptions {
    onFlush?: (batch: RoutePoint[]) => Promise<void> | void;
    flushIntervalMs?: number;
    /** Skip readings whose `accuracy` exceeds this threshold (in meters). */
    minAccuracyM?: number;
}

export interface UseGeoTrackerResult {
    isTracking: boolean;
    isPaused: boolean;
    points: RoutePoint[];
    currentPosition: RoutePoint | null;
    error: string | null;
    durationS: number;
    distanceM: number;
    start: () => void;
    pause: () => void;
    resume: () => void;
    stop: () => Promise<void>;
}

/* Haversine formula in km, copied from the backend `calculations.ts`. */
function haversineDistanceM(a: RoutePoint, b: RoutePoint): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h)) * 1000;
}

export function useGeoTracker(options: UseGeoTrackerOptions = {}): UseGeoTrackerResult {
    // 200m default accuracy threshold — generous enough that browser GPS on a
    // laptop indoors (typically 50–150m) still produces usable points. The
    // recorder UI shows a "Waiting for GPS…" hint until the first fix arrives.
    const { onFlush, flushIntervalMs = 30_000, minAccuracyM = 200 } = options;

    const [isTracking, setIsTracking] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [points, setPoints] = useState<RoutePoint[]>([]);
    const [currentPosition, setCurrentPosition] = useState<RoutePoint | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [durationS, setDurationS] = useState(0);
    const [distanceM, setDistanceM] = useState(0);

    // Refs hold the live state that the geolocation callback / interval can't
    // close over via React state.
    const watchIdRef = useRef<number | null>(null);
    const flushTimerRef = useRef<number | null>(null);
    const tickTimerRef = useRef<number | null>(null);
    const pendingBufferRef = useRef<RoutePoint[]>([]);
    const isPausedRef = useRef(false);
    const startTimeRef = useRef<number | null>(null);
    const pausedElapsedRef = useRef(0);
    const pauseStartedAtRef = useRef<number | null>(null);
    const lastPointRef = useRef<RoutePoint | null>(null);

    const flush = useCallback(async () => {
        if (pendingBufferRef.current.length === 0 || !onFlush) return;
        const batch = pendingBufferRef.current;
        pendingBufferRef.current = [];
        try {
            await onFlush(batch);
        } catch (err) {
            // Re-queue on failure so the next interval retries the same data.
            pendingBufferRef.current = [...batch, ...pendingBufferRef.current];
            console.error('[useGeoTracker] flush failed, will retry:', err);
        }
    }, [onFlush]);

    const start = useCallback(() => {
        if (isTracking) return;
        setError(null);
        setPoints([]);
        setCurrentPosition(null);
        setDistanceM(0);
        setDurationS(0);
        pendingBufferRef.current = [];
        startTimeRef.current = Date.now();
        pausedElapsedRef.current = 0;
        pauseStartedAtRef.current = null;
        lastPointRef.current = null;
        isPausedRef.current = false;
        setIsPaused(false);

        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setError('Geolocation is not supported in this browser.');
            return;
        }

        const id = navigator.geolocation.watchPosition(
            (position) => {
                if (isPausedRef.current) return;
                const { latitude, longitude, altitude, speed, accuracy } = position.coords;

                // Skip glaringly inaccurate readings (initial fixes are noisy).
                if (accuracy && accuracy > minAccuracyM) return;

                const point: RoutePoint = {
                    ts: new Date(position.timestamp).toISOString(),
                    lat: latitude,
                    lng: longitude,
                    elev: altitude ?? undefined,
                    speed_mps: speed ?? undefined,
                };

                // Update cumulative distance from the last accepted point.
                const last = lastPointRef.current;
                if (last) {
                    const dM = haversineDistanceM(last, point);
                    // Filter out tiny <2m jitter that compounds while standing still.
                    if (dM > 2) {
                        setDistanceM((prev) => prev + dM);
                        lastPointRef.current = point;
                    }
                } else {
                    lastPointRef.current = point;
                }

                setCurrentPosition(point);
                setPoints((prev) => [...prev, point]);
                pendingBufferRef.current.push(point);
            },
            (err) => {
                setError(
                    err.code === err.PERMISSION_DENIED
                        ? 'Location permission denied. Enable it in your browser settings.'
                        : `GPS error: ${err.message}`,
                );
            },
            { enableHighAccuracy: true, maximumAge: 1000, timeout: 15_000 },
        );

        watchIdRef.current = id;
        setIsTracking(true);

        // Flush buffer to server on a steady cadence.
        flushTimerRef.current = window.setInterval(() => {
            void flush();
        }, flushIntervalMs);

        // Tick duration every second.
        tickTimerRef.current = window.setInterval(() => {
            if (!startTimeRef.current || isPausedRef.current) return;
            const elapsed =
                (Date.now() - startTimeRef.current - pausedElapsedRef.current) / 1000;
            setDurationS(Math.max(0, Math.floor(elapsed)));
        }, 1000);
    }, [isTracking, flush, flushIntervalMs, minAccuracyM]);

    const pause = useCallback(() => {
        if (!isTracking || isPausedRef.current) return;
        isPausedRef.current = true;
        pauseStartedAtRef.current = Date.now();
        setIsPaused(true);
    }, [isTracking]);

    const resume = useCallback(() => {
        if (!isTracking || !isPausedRef.current) return;
        if (pauseStartedAtRef.current) {
            pausedElapsedRef.current += Date.now() - pauseStartedAtRef.current;
            pauseStartedAtRef.current = null;
        }
        isPausedRef.current = false;
        setIsPaused(false);
    }, [isTracking]);

    const stop = useCallback(async () => {
        if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }
        if (flushTimerRef.current !== null) {
            window.clearInterval(flushTimerRef.current);
            flushTimerRef.current = null;
        }
        if (tickTimerRef.current !== null) {
            window.clearInterval(tickTimerRef.current);
            tickTimerRef.current = null;
        }
        setIsTracking(false);
        setIsPaused(false);
        // One last flush so we don't lose the tail of the recording.
        await flush();
    }, [flush]);

    // Safety net: tear down if the component unmounts mid-recording.
    useEffect(() => {
        return () => {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
            }
            if (flushTimerRef.current !== null) {
                window.clearInterval(flushTimerRef.current);
            }
            if (tickTimerRef.current !== null) {
                window.clearInterval(tickTimerRef.current);
            }
        };
    }, []);

    return {
        isTracking,
        isPaused,
        points,
        currentPosition,
        error,
        durationS,
        distanceM,
        start,
        pause,
        resume,
        stop,
    };
}
