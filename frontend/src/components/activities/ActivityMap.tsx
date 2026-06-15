import { useEffect, useMemo } from 'react';
import {
    MapContainer,
    TileLayer,
    Polyline,
    Marker,
    CircleMarker,
    useMap,
} from 'react-leaflet';
import L, { type LatLngExpression } from 'leaflet';
import markerIconUrl from 'leaflet/dist/images/marker-icon.png';
import markerIcon2xUrl from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png';
import { cn } from '@/lib/utils';
import { getActivityMeta } from '@/lib/constants/activity-types';

/* ----------------------------------------------------------------------------
 * Leaflet ships PNG icons but webpack/Vite can't infer the URLs from the CSS.
 * Override the default icon paths once at module load — this is the canonical
 * workaround documented in the Leaflet docs.
 * -------------------------------------------------------------------------- */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2xUrl,
    iconUrl: markerIconUrl,
    shadowUrl: markerShadowUrl,
});

interface RoutePointLatLng {
    lat: number;
    lng: number;
}

interface ActivityMapProps {
    points: RoutePointLatLng[];
    /** Activity type — controls the route color. */
    activityType?: string;
    /** Optional live current-position dot, used by the recorder. */
    livePosition?: RoutePointLatLng | null;
    /** Auto-recenter on `livePosition` updates (recorder mode). */
    followLive?: boolean;
    /** When true, render the map tiles even with zero points (recording mode). */
    alwaysShowMap?: boolean;
    /** Overlay banner — e.g. "Waiting for GPS…". */
    overlayMessage?: string | null;
    height?: string;
    className?: string;
}

/**
 * Re-centers / re-zooms the map whenever the underlying data changes. Kept
 * as a tiny child component so it can call `useMap()` (which needs the
 * map context).
 */
function FitBoundsToData({
    points,
    livePosition,
    followLive,
}: {
    points: RoutePointLatLng[];
    livePosition?: RoutePointLatLng | null;
    followLive?: boolean;
}) {
    const map = useMap();

    useEffect(() => {
        if (followLive && livePosition) {
            map.setView([livePosition.lat, livePosition.lng], 16, { animate: true });
            return;
        }
        if (points.length === 0) return;
        if (points.length === 1) {
            const only = points[0]!;
            map.setView([only.lat, only.lng], 15, { animate: false });
            return;
        }
        const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [40, 40], animate: false });
    }, [map, points, livePosition, followLive]);

    return null;
}

/**
 * Map showing an activity route. Renders a polyline + start/end markers,
 * plus an optional pulsing dot for the live recording position.
 *
 * Empty state: if there are zero points, we render a placeholder message
 * instead of a useless world map.
 */
export function ActivityMap({
    points,
    activityType,
    livePosition = null,
    followLive = false,
    alwaysShowMap = false,
    overlayMessage = null,
    height = '320px',
    className,
}: ActivityMapProps) {
    const meta = getActivityMeta(activityType ?? 'OTHER');
    const polyline: LatLngExpression[] = useMemo(
        () => points.map((p) => [p.lat, p.lng]),
        [points],
    );

    const startPoint = points[0];
    const endPoint = points.length > 1 ? points[points.length - 1] : null;
    const center: LatLngExpression = livePosition
        ? [livePosition.lat, livePosition.lng]
        : startPoint
            ? [startPoint.lat, startPoint.lng]
            : [12.9716, 77.5946]; // Bangalore — neutral default

    const hasRoute = points.length > 0 || Boolean(livePosition);

    // Only render the "no route recorded" placeholder for completed activities.
    // While recording (`alwaysShowMap`), we always render the tile layer so the
    // user sees a real map straight away, with an optional "Waiting for GPS…"
    // banner overlaid until the first position arrives.
    if (!hasRoute && !alwaysShowMap) {
        return (
            <div
                style={{ height }}
                className={cn(
                    'grid place-items-center rounded-xl border border-dashed border-border bg-muted/30',
                    className,
                )}
            >
                <div className="space-y-1 text-center">
                    <p className="text-sm font-medium">No route recorded</p>
                    <p className="text-xs text-muted-foreground">
                        Start a new activity to capture your GPS path.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div
            style={{ height }}
            className={cn(
                'relative overflow-hidden rounded-xl border border-border',
                className,
            )}
        >
            <MapContainer
                center={center}
                zoom={14}
                scrollWheelZoom
                style={{ height: '100%', width: '100%' }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {polyline.length > 1 && (
                    <Polyline
                        positions={polyline}
                        pathOptions={{ color: meta.accent, weight: 4, opacity: 0.85 }}
                    />
                )}

                {startPoint && (
                    <Marker position={[startPoint.lat, startPoint.lng]} />
                )}
                {endPoint && <Marker position={[endPoint.lat, endPoint.lng]} />}

                {livePosition && (
                    <CircleMarker
                        center={[livePosition.lat, livePosition.lng]}
                        radius={8}
                        pathOptions={{
                            color: meta.accent,
                            fillColor: meta.accent,
                            fillOpacity: 0.9,
                            weight: 3,
                        }}
                    />
                )}

                <FitBoundsToData
                    points={points}
                    livePosition={livePosition}
                    followLive={followLive}
                />
            </MapContainer>

            {overlayMessage && (
                <div className="pointer-events-none absolute left-1/2 top-4 z-[1000] -translate-x-1/2 rounded-full bg-background/95 px-4 py-1.5 text-xs font-medium shadow-elevated backdrop-blur">
                    {overlayMessage}
                </div>
            )}
        </div>
    );
}
