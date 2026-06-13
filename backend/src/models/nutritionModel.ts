import pool from '../config/db';

export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';

export interface Food {
    id: string;
    name: string;
    brand: string | null;
    serving_g: number;
    calories: number;
    protein_g: number | null;
    carbs_g: number | null;
    fat_g: number | null;
    source: string;
}

export interface NutritionLog {
    id: string;
    user_id: string;
    ts: Date;
    meal: MealType;
    food_id: string | null;
    name: string | null;
    calories: number;
    protein_g: number | null;
    carbs_g: number | null;
    fat_g: number | null;
}

export const searchFoods = async (queryStr: string, limit = 20): Promise<Food[]> => {
    const sql = `
        SELECT * FROM foods
        WHERE name ILIKE $1 OR brand ILIKE $1
        ORDER BY
            CASE WHEN source = 'SYSTEM' THEN 0 ELSE 1 END,
            name ASC
        LIMIT $2;
    `;
    const result = await pool.query<Food>(sql, [`%${queryStr}%`, limit]);
    return result.rows;
};

export const insertFood = async (
    name: string,
    brand: string | null,
    servingG: number,
    calories: number,
    proteinG: number | null,
    carbsG: number | null,
    fatG: number | null,
    source = 'USER',
): Promise<Food> => {
    const sql = `
        INSERT INTO foods (name, brand, serving_g, calories, protein_g, carbs_g, fat_g, source)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *;
    `;
    const result = await pool.query<Food>(sql, [
        name,
        brand,
        servingG,
        calories,
        proteinG,
        carbsG,
        fatG,
        source,
    ]);
    return result.rows[0]!;
};

export const insertNutritionLog = async (
    userId: string,
    ts: string,
    meal: MealType,
    foodId: string | null,
    name: string | null,
    calories: number,
    proteinG: number | null,
    carbsG: number | null,
    fatG: number | null,
): Promise<NutritionLog> => {
    const sql = `
        INSERT INTO nutrition_logs (user_id, ts, meal, food_id, name, calories, protein_g, carbs_g, fat_g)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *;
    `;
    const result = await pool.query<NutritionLog>(sql, [
        userId,
        ts,
        meal,
        foodId,
        name,
        calories,
        proteinG,
        carbsG,
        fatG,
    ]);
    return result.rows[0]!;
};

export const getLogsByDate = async (
    userId: string,
    date: string,
): Promise<NutritionLog[]> => {
    const sql = `
        SELECT * FROM nutrition_logs
        WHERE user_id = $1 AND ts::date = $2::date
        ORDER BY ts ASC;
    `;
    const result = await pool.query<NutritionLog>(sql, [userId, date]);
    return result.rows;
};

export interface DailyMacroSummary {
    date: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    by_meal: Record<MealType, { calories: number; protein_g: number; carbs_g: number; fat_g: number }>;
}

export const getDailySummary = async (
    userId: string,
    date: string,
): Promise<DailyMacroSummary> => {
    const sql = `
        SELECT
            meal,
            COALESCE(SUM(calories), 0)::int AS calories,
            COALESCE(SUM(protein_g), 0)::numeric AS protein_g,
            COALESCE(SUM(carbs_g), 0)::numeric AS carbs_g,
            COALESCE(SUM(fat_g), 0)::numeric AS fat_g
        FROM nutrition_logs
        WHERE user_id = $1 AND ts::date = $2::date
        GROUP BY meal;
    `;
    const result = await pool.query<{
        meal: MealType;
        calories: number;
        protein_g: string;
        carbs_g: string;
        fat_g: string;
    }>(sql, [userId, date]);

    const byMeal: DailyMacroSummary['by_meal'] = {
        BREAKFAST: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
        LUNCH: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
        DINNER: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
        SNACK: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
    };

    let totalCal = 0;
    let totalP = 0;
    let totalC = 0;
    let totalF = 0;

    for (const row of result.rows) {
        const p = parseFloat(row.protein_g);
        const c = parseFloat(row.carbs_g);
        const f = parseFloat(row.fat_g);
        byMeal[row.meal] = {
            calories: row.calories,
            protein_g: p,
            carbs_g: c,
            fat_g: f,
        };
        totalCal += row.calories;
        totalP += p;
        totalC += c;
        totalF += f;
    }

    return {
        date,
        calories: totalCal,
        protein_g: Math.round(totalP * 100) / 100,
        carbs_g: Math.round(totalC * 100) / 100,
        fat_g: Math.round(totalF * 100) / 100,
        by_meal: byMeal,
    };
};

export const deleteNutritionLog = async (
    logId: string,
    userId: string,
): Promise<boolean> => {
    const sql = `DELETE FROM nutrition_logs WHERE id = $1 AND user_id = $2;`;
    const result = await pool.query(sql, [logId, userId]);
    return (result.rowCount ?? 0) > 0;
};
