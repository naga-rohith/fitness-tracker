import * as XLSX from 'xlsx';
import type { Activity } from '@/types/health.types';
import type {
    HrPoint,
    SleepSession,
    WeightEntry,
} from '@/types/health.types';

/* ============================================================================
 * Excel export helpers.
 *
 * Each function below builds an .xlsx in-memory and triggers a browser
 * download. We use SheetJS (`xlsx`) so users can open the file in Excel,
 * Numbers, Google Sheets, or LibreOffice without any conversion.
 *
 * File names are namespaced + ISO-dated so downloads don't overwrite each
 * other when a user exports multiple times.
 * ========================================================================== */

function todayStamp(): string {
    return new Date().toISOString().split('T')[0]!;
}

function downloadWorkbook(book: XLSX.WorkBook, filename: string) {
    XLSX.writeFile(book, filename, { bookType: 'xlsx', compression: true });
}

export function exportActivitiesToExcel(activities: Activity[]) {
    const rows = activities.map((a) => ({
        Date: a.started_at,
        Type: a.type,
        Source: a.source,
        'Duration (min)': a.duration_s ? Math.round(a.duration_s / 60) : '',
        'Distance (km)': a.distance_m ? +(a.distance_m / 1000).toFixed(2) : '',
        Calories: a.calories ?? '',
        'Avg HR': a.avg_hr ?? '',
        'Max HR': a.max_hr ?? '',
        ID: a.id,
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Activities');
    downloadWorkbook(book, `pulse-activities-${todayStamp()}.xlsx`);
}

export function exportWeightHistoryToExcel(entries: WeightEntry[]) {
    const rows = entries.map((e) => ({
        Date: e.date,
        'Weight (kg)': e.weight_kg,
        'Body fat (%)': e.body_fat_pct ?? '',
        Source: e.source,
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Weight');
    downloadWorkbook(book, `pulse-weight-${todayStamp()}.xlsx`);
}

export function exportSleepHistoryToExcel(sessions: SleepSession[]) {
    const rows = sessions.map((s) => ({
        Date: s.date,
        Start: s.start_at,
        End: s.end_at,
        'Duration (min)': s.duration_min,
        'Duration (h)': +(s.duration_min / 60).toFixed(2),
        Score: s.score ?? '',
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Sleep');
    downloadWorkbook(book, `pulse-sleep-${todayStamp()}.xlsx`);
}

export function exportHeartRateToExcel(points: HrPoint[]) {
    const rows = points.map((p) => ({
        Timestamp: p.bucket,
        'HR avg': p.hr_avg,
        'HR max': p.hr_max,
        'HR min': p.hr_min,
        Samples: p.sample_count,
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Heart Rate');
    downloadWorkbook(book, `pulse-heart-rate-${todayStamp()}.xlsx`);
}
