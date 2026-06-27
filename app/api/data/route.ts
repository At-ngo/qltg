import { NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';

// ==========================================
// Upstash Redis — Cloud database (free tier)
// Thay thế db.json trên filesystem
// ==========================================
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const DB_KEY = 'qltg_data'; // Key lưu toàn bộ dữ liệu

export async function GET() {
  try {
    const data = await redis.get(DB_KEY);
    if (!data) {
      return NextResponse.json({ success: true, data: {} });
    }
    // Upstash tự parse JSON, nên data đã là object
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Redis GET error:', error);
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Đọc dữ liệu cũ
    let existingData: Record<string, unknown> = {};
    try {
      const current = await redis.get<Record<string, unknown>>(DB_KEY);
      if (current) existingData = current;
    } catch {
      // Ignore — first time write
    }

    // Merge dữ liệu mới vào dữ liệu cũ
    const newData = { ...existingData, ...body };
    await redis.set(DB_KEY, newData);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Redis POST error:', error);
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
