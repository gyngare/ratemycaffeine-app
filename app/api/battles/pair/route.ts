import { NextResponse } from "next/server";
import { battlePair } from "@/lib/data";
import { issueToken } from "@/lib/battle-token";
import { isCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const c = new URL(req.url).searchParams.get("category");
  const pair = await battlePair(isCategory(c) ? c : undefined);
  if (!pair) return NextResponse.json({ error: "Not enough drinks in this category yet." }, { status: 404 });
  return NextResponse.json({ pair, token: issueToken(pair[0].id, pair[1].id) });
}
