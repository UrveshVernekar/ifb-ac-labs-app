export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureDatabaseProvisioned } = await import("@/lib/db-init");
    await ensureDatabaseProvisioned();
  }
}
