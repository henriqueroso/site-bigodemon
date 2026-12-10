import { NextRequest, NextResponse } from 'next/server';
import {
  CATEGORIES,
  CategoryId,
  getRecentEvents,
  recordEvent,
} from '@/lib/store';

export async function GET() {
  return NextResponse.json({
    events: getRecentEvents(25),
  });
}

export async function POST(req: NextRequest) {
  // Se definir MOD_API_SECRET no .env.local, valida a chave; se não definir, aceita livremente em dev
  const secret = process.env.MOD_API_SECRET;
  if (secret) {
    const apiKey = req.headers.get('x-api-key');
    if (apiKey !== secret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  try {
    const body = await req.json();
    const {
      event_id,
      player_uuid,
      username,
      category,
      amount = 1,
      metadata = {},
      timestamp,
    } = body;

    if (!event_id || !player_uuid || !username || !category) {
      return NextResponse.json(
        { error: 'Campos obrigatórios: event_id, player_uuid, username, category' },
        { status: 400 }
      );
    }

    const validCategory = CATEGORIES.some((c) => c.id === category);
    if (!validCategory) {
      return NextResponse.json(
        { error: `Categoria inválida: ${category}` },
        { status: 400 }
      );
    }

    const result = recordEvent({
      event_id: String(event_id),
      player_uuid: String(player_uuid),
      username: String(username),
      category: category as CategoryId,
      amount: Number(amount),
      metadata,
      occurred_at: timestamp
        ? new Date(timestamp).toISOString()
        : new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ error: 'Payload JSON inválido' }, { status: 400 });
  }
}