import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/* The app's primary color is sunrise orange — wrong for water. We override
 * to a vibrant water-blue across the whole Water UI for visual semantics. */
const WATER_COLOR = 'hsl(199, 89%, 48%)';
const WATER_COLOR_DEEP = 'hsl(204, 94%, 35%)';

interface WaterGlassProps {
    percent: number;
    /** Total ml — displayed front-and-center. */
    totalMl?: number;
    /** Daily goal in ml — used to compute the "remaining" hint. */
    goalMl?: number;
    className?: string;
}

/**
 * Hero water visualization for the Health → Water tab.
 *
 * Renders a tall, premium-looking glass with:
 *   - Animated fill height tied to `percent`
 *   - Continuous wave motion on the water surface
 *   - Floating bubbles when the user is making progress (>5%)
 *   - A subtle goal-met glow when percent reaches 100
 */
export function WaterGlass({
    percent,
    totalMl = 0,
    goalMl = 2000,
    className,
}: WaterGlassProps) {
    const clamped = Math.max(0, Math.min(100, percent));
    const goalMet = clamped >= 100;
    const remainingMl = Math.max(0, goalMl - totalMl);

    // Vertical translate for the wave path — animates infinitely L↔R for a
    // gentle "ripple" effect.
    const waveY = 130 - (clamped / 100) * 118;

    return (
        <div className={cn('flex flex-col items-center gap-4', className)}>
            {/* The glass */}
            <div className="relative">
                {goalMet && (
                    <motion.div
                        className="absolute inset-0 rounded-full blur-2xl"
                        style={{ backgroundColor: `${WATER_COLOR}4D` /* ~30% alpha */ }}
                        animate={{ opacity: [0.4, 0.7, 0.4] }}
                        transition={{
                            duration: 2.5,
                            repeat: Infinity,
                            ease: 'easeInOut',
                        }}
                    />
                )}

                <svg
                    viewBox="0 0 120 160"
                    className="relative h-56 w-44 drop-shadow-xl sm:h-64 sm:w-52"
                >
                    <defs>
                        {/* Water gradient — lighter top, deeper at the bottom */}
                        <linearGradient id="water-grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={WATER_COLOR} stopOpacity={0.75} />
                            <stop offset="100%" stopColor={WATER_COLOR_DEEP} stopOpacity={0.95} />
                        </linearGradient>
                        {/* Glass body clip — slight trapezoid + rounded base */}
                        <clipPath id="glass-clip">
                            <path d="M 22 12 L 98 12 L 92 148 Q 92 152 88 152 L 32 152 Q 28 152 28 148 Z" />
                        </clipPath>
                    </defs>

                    {/* Glass outline */}
                    <path
                        d="M 20 10 L 100 10 L 94 150 Q 94 154 90 154 L 30 154 Q 26 154 26 150 Z"
                        fill="hsl(var(--muted) / 0.25)"
                        stroke="hsl(var(--border))"
                        strokeWidth="2"
                    />

                    {/* Tick marks on the side — every 25% */}
                    {[25, 50, 75].map((tick) => {
                        const y = 154 - (tick / 100) * 142;
                        return (
                            <line
                                key={tick}
                                x1="22"
                                x2="30"
                                y1={y}
                                y2={y}
                                stroke="hsl(var(--border))"
                                strokeWidth="1"
                            />
                        );
                    })}

                    {/* Water fill — clipped to glass shape */}
                    <g clipPath="url(#glass-clip)">
                        <motion.rect
                            x="0"
                            width="120"
                            initial={false}
                            animate={{
                                y: waveY + 8,
                                height: 160 - (waveY + 8),
                            }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            fill="url(#water-grad)"
                        />

                        {/* Animated wave — sliding sine wave that sits on the water surface */}
                        {clamped > 0 && (
                            <motion.g
                                initial={false}
                                animate={{ y: waveY }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <motion.path
                                    d="M -40 8 Q -10 0 20 8 T 80 8 T 140 8 T 200 8 L 200 16 L -40 16 Z"
                                    fill={WATER_COLOR}
                                    opacity={0.6}
                                    animate={{ x: [0, -60, 0] }}
                                    transition={{
                                        duration: 4,
                                        repeat: Infinity,
                                        ease: 'linear',
                                    }}
                                />
                                <motion.path
                                    d="M -40 4 Q -10 12 20 4 T 80 4 T 140 4 T 200 4 L 200 12 L -40 12 Z"
                                    fill="white"
                                    opacity={0.3}
                                    animate={{ x: [0, 60, 0] }}
                                    transition={{
                                        duration: 5,
                                        repeat: Infinity,
                                        ease: 'linear',
                                    }}
                                />
                            </motion.g>
                        )}

                        {/* Rising bubbles — only when there's at least some water */}
                        {clamped > 5 && (
                            <g>
                                {[
                                    { cx: 42, delay: 0, size: 2.5 },
                                    { cx: 60, delay: 1.2, size: 3 },
                                    { cx: 78, delay: 2.4, size: 2 },
                                ].map((b) => (
                                    <motion.circle
                                        key={b.cx}
                                        cx={b.cx}
                                        r={b.size}
                                        fill="white"
                                        opacity={0.4}
                                        initial={{ cy: 150 }}
                                        animate={{
                                            cy: [150, waveY + 10],
                                            opacity: [0, 0.5, 0],
                                        }}
                                        transition={{
                                            duration: 3.5,
                                            repeat: Infinity,
                                            delay: b.delay,
                                            ease: 'easeOut',
                                        }}
                                    />
                                ))}
                            </g>
                        )}
                    </g>
                </svg>
            </div>

            {/* Center stats — readable on any background, no overlap */}
            <div className="space-y-1 text-center">
                <p className="text-5xl font-bold tabular-nums tracking-tight">
                    {totalMl.toLocaleString()}
                    <span className="ml-1 text-xl font-medium text-muted-foreground">
                        ml
                    </span>
                </p>
                <p className="text-sm text-muted-foreground">
                    {goalMet ? (
                        <span className="font-medium" style={{ color: WATER_COLOR_DEEP }}>
                            🎉 Goal reached!
                        </span>
                    ) : (
                        <>
                            {remainingMl.toLocaleString()} ml to goal
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}
