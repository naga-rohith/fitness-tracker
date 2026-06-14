import { z } from 'zod';

/**
 * Single combined schema for the whole onboarding wizard.
 * Each step validates only its own subset of fields via `trigger(stepFields[i])`.
 */
export const onboardingSchema = z.object({
    // --- Step 1: Basics --------------------------------------------------------
    dob: z
        .string()
        .min(1, 'Date of birth is required')
        .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Invalid date')
        .refine((v) => new Date(v) < new Date(), 'Date of birth must be in the past')
        .refine((v) => {
            const age = (Date.now() - new Date(v).getTime()) / (365.25 * 864e5);
            return age >= 13 && age <= 120;
        }, 'You must be between 13 and 120 years old'),
    sex: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'], {
        errorMap: () => ({ message: 'Please pick one' }),
    }),

    // --- Step 2: Body ----------------------------------------------------------
    height_cm: z.coerce
        .number({ invalid_type_error: 'Height is required' })
        .min(50, 'Height must be at least 50 cm')
        .max(272, 'Height must be under 272 cm'),
    weight_kg: z.coerce
        .number({ invalid_type_error: 'Weight is required' })
        .min(20, 'Weight must be at least 20 kg')
        .max(500, 'Weight must be under 500 kg'),

    // --- Step 3: Activity ------------------------------------------------------
    resting_hr: z
        .union([
            z.coerce
                .number()
                .min(30, 'Must be at least 30 bpm')
                .max(110, 'Must be under 110 bpm'),
            z.literal(''),
        ])
        .optional()
        .transform((v) => (v === '' || v === undefined ? undefined : (v as number))),
    max_hr: z
        .union([
            z.coerce
                .number()
                .min(100, 'Must be at least 100 bpm')
                .max(230, 'Must be under 230 bpm'),
            z.literal(''),
        ])
        .optional()
        .transform((v) => (v === '' || v === undefined ? undefined : (v as number))),
    timezone: z.string().min(1, 'Pick a timezone').default('Asia/Kolkata'),

    // --- Step 4: Photo ---------------------------------------------------------
    profile_image: z.string().optional(),
});

export type OnboardingFormValues = z.infer<typeof onboardingSchema>;

export const STEP_FIELDS = [
    ['dob', 'sex'],
    ['height_cm', 'weight_kg'],
    ['resting_hr', 'max_hr', 'timezone'],
    ['profile_image'],
] as const satisfies ReadonlyArray<ReadonlyArray<keyof OnboardingFormValues>>;

export const STEP_META = [
    {
        title: 'The basics',
        subtitle: 'Tell us when you were born so we can tailor your zones.',
    },
    {
        title: 'Body metrics',
        subtitle: 'Used to compute calories, BMI, and stride length.',
    },
    {
        title: 'Activity profile',
        subtitle: 'Heart-rate ranges help us match training zones to YOU.',
    },
    {
        title: 'Make it yours',
        subtitle: 'A photo is optional — you can always add one later.',
    },
] as const;

export const TIMEZONE_OPTIONS = [
    { value: 'Asia/Kolkata', label: '🇮🇳 India (IST)' },
    { value: 'America/New_York', label: '🇺🇸 New York (EST)' },
    { value: 'America/Los_Angeles', label: '🇺🇸 Los Angeles (PST)' },
    { value: 'Europe/London', label: '🇬🇧 London (GMT)' },
    { value: 'Europe/Berlin', label: '🇩🇪 Berlin (CET)' },
    { value: 'Asia/Tokyo', label: '🇯🇵 Tokyo (JST)' },
    { value: 'Asia/Dubai', label: '🇦🇪 Dubai (GST)' },
    { value: 'Asia/Singapore', label: '🇸🇬 Singapore (SGT)' },
    { value: 'Australia/Sydney', label: '🇦🇺 Sydney (AEST)' },
];
