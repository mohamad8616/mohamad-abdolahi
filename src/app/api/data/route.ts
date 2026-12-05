import { NextResponse } from "next/server";

import prisma from "@/app/lib/prisma";
import { items as fallbackProjects } from "@/app/lib/data";

// Data comes from the database, so this route must not be cached/prerendered.
export const dynamic = "force-dynamic";

//FOR CHANGE BIGINT TYPE OF CREATEDAT TO NUMBER
function serializeBigInt(obj: unknown) {
  return JSON.parse(
    JSON.stringify(obj, (_, value) =>
      typeof value === "bigint" ? Number(value) : value,
    ),
  );
}
export async function GET() {
  try {
    const data = await prisma.project.findMany();

    if (!data) {
      throw new Error("Database connection not established");
    }

    const safeData = serializeBigInt(data);

    return NextResponse.json({
      success: true,
      safeData,
      count: safeData.length,
    });
  } catch (error) {
    // Keep the portfolio usable when the database is unavailable
    // (missing DATABASE_URL, network/cold-start issues, etc.).
    console.error("Database query error:", error);

    const safeData = fallbackProjects.map((project, index) => ({
      id: index + 1,
      ...project,
    }));

    return NextResponse.json({
      success: true,
      safeData,
      count: safeData.length,
      fallback: true,
    });
  }
}
