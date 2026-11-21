import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;
    const modelCode = searchParams.get('modelCode');
    const paramKey = searchParams.get('paramKey');

    // 1. Fetch models
    const models = await query<any[]>(
      `SELECT id, model_code, model_name FROM product_model WHERE active = 1 ORDER BY id ASC`
    );

    // 2. Fetch all spec baselines
    const baselines = await query<any[]>(
      `SELECT model_id, param_key, rated_min, rated_max, baseline_val FROM model_spec_baseline WHERE active = 1`
    );

    const baselineMap: Record<number, Record<string, any>> = {};
    for (const b of baselines) {
      if (!baselineMap[b.model_id]) baselineMap[b.model_id] = {};
      baselineMap[b.model_id][b.param_key] = {
        min: b.rated_min !== null ? Number(b.rated_min) : null,
        max: b.rated_max !== null ? Number(b.rated_max) : null,
        base: Number(b.baseline_val),
      };
    }

    // 3. Fetch trend records
    let trendSql = `
      SELECT 
        mtr.id AS trend_id,
        mtr.lab_id,
        lm.lab_code,
        mtr.model_id,
        pm.model_code,
        pm.model_name,
        mtr.param_key,
        CAST(mtr.measured_value AS DOUBLE) AS measured_value,
        mtr.tested_at,
        tr.request_no
      FROM model_trend_record mtr
      JOIN product_model pm ON mtr.model_id = pm.id
      JOIN lab_master lm ON mtr.lab_id = lm.id
      LEFT JOIN test_request_item tri ON mtr.request_item_id = tri.id
      LEFT JOIN test_request tr ON tri.request_id = tr.id
      WHERE mtr.lab_id = ? AND mtr.active = 1
    `;
    const params: any[] = [labId];

    if (modelCode) {
      trendSql += ` AND pm.model_code = ?`;
      params.push(modelCode);
    }
    if (paramKey) {
      trendSql += ` AND mtr.param_key = ?`;
      params.push(paramKey);
    }

    trendSql += ` ORDER BY mtr.tested_at ASC`;

    const records = await query<any[]>(trendSql, params);

    // Parameter metadata
    const paramMeta: Record<string, { label: string; unit: string }> = {
      FL: { label: 'Full Load Capacity', unit: 'W' },
      HL: { label: 'Half Load Capacity', unit: 'W' },
      PC: { label: 'Power Consumption', unit: 'W' },
      ISEER: { label: 'Energy Efficiency (ISEER)', unit: 'Wh/Wh' },
      CSEC: { label: 'Seasonal Energy (CSEC)', unit: 'kWh' },
    };

    // Calculate overview for models
    const modelOverviews = models.map((m) => {
      const modelSpecs = baselineMap[m.id] || {};
      const modelEntries = records.filter((r) => r.model_id === m.id);

      let outOfTolerance = 0;
      for (const e of modelEntries) {
        const spec = modelSpecs[e.param_key];
        if (spec) {
          if (spec.min !== null && e.measured_value < spec.min) outOfTolerance++;
          if (spec.max !== null && e.measured_value > spec.max) outOfTolerance++;
        }
      }

      // Latest record per parameter
      const latestEntries = modelEntries.slice(-5);
      const latestObj: any = latestEntries.length ? { tested_at: latestEntries[latestEntries.length - 1].tested_at } : null;
      if (latestObj) {
        for (const e of latestEntries) {
          latestObj[e.param_key] = e.measured_value;
        }
      }

      return {
        id: m.id,
        model_code: m.model_code,
        model_name: m.model_name,
        specs: {
          FL: { ...(modelSpecs['FL'] || { min: 4800, max: null, base: 5100 }), unit: 'W' },
          HL: { ...(modelSpecs['HL'] || { min: 2400, max: null, base: 2550 }), unit: 'W' },
          PC: { ...(modelSpecs['PC'] || { min: null, max: 1650, base: 1580 }), unit: 'W' },
          ISEER: { ...(modelSpecs['ISEER'] || { min: 3.8, max: null, base: 3.92 }), unit: 'Wh/Wh' },
          CSEC: { ...(modelSpecs['CSEC'] || { min: null, max: 1050, base: 1010 }), unit: 'kWh' },
        },
        entriesCount: modelEntries.length,
        outOfToleranceCount: outOfTolerance,
        latest: latestObj,
      };
    });

    return NextResponse.json({
      models: modelOverviews,
      records,
      paramMeta,
    });
  } catch (error: any) {
    console.error('Error fetching trend data:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      lab_id = 1,
      model_id,
      param_key,
      measured_value,
      tested_at,
      created_by = 1,
    } = body;

    if (!model_id || !param_key || measured_value === undefined) {
      return NextResponse.json({ error: 'model_id, param_key, and measured_value are required' }, { status: 400 });
    }

    const testDate = tested_at ? new Date(tested_at) : new Date();

    const res = await query<any>(
      `
      INSERT INTO model_trend_record (
        lab_id, model_id, param_key, measured_value, tested_at,
        created_by, created_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, NOW()
      )
      `,
      [lab_id, model_id, param_key, measured_value, testDate, created_by]
    );

    return NextResponse.json({ success: true, id: res.insertId, message: 'Measurement point recorded' });
  } catch (error: any) {
    console.error('Error recording trend measurement:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
