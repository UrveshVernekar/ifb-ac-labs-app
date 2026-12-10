import { query } from "@/lib/db";

/**
 * Resolves an existing active product_model by model_code (case-insensitive),
 * or creates a new product_model record when the user enters a new Model No. & Model Name manually.
 */
export async function resolveOrCreateProductModel(params: {
  modelId?: number | string | null;
  modelNo?: string | null;
  modelName?: string | null;
  brand?: string | null;
  userId: number;
}): Promise<number | null> {
  const { modelId, modelNo, modelName, brand, userId } = params;
  const code = modelNo?.trim();
  const name = modelName?.trim();

  if (code) {
    const existing = await query<any[]>(
      `SELECT id FROM product_model WHERE LOWER(model_code) = LOWER(?) AND active = 1 LIMIT 1`,
      [code]
    );
    if (existing.length > 0) {
      return Number(existing[0].id);
    }

    const res: any = await query(
      `INSERT INTO product_model (model_code, model_name, brand, active, created_by)
       VALUES (?, ?, ?, 1, ?)`,
      [code, name || code, brand?.trim() || "IFB", userId || 1]
    );
    return Number(res.insertId);
  }

  if (modelId) {
    return Number(modelId);
  }

  return null;
}
