import { NextResponse } from "next/server";
import { processDueAdvanceRequestReminders } from "@/lib/ar-reminders";

export async function POST() {
  try {
    const result = await processDueAdvanceRequestReminders();
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error("AR reminder check failed:", error);
    return NextResponse.json({ error: error.message || "Failed to process reminders" }, { status: 500 });
  }
}

export async function GET() {
  return POST();
}
