import { NextResponse } from 'next/server';
import {
  getAllPlayers,
  registerPlayerInStore,
  removePlayerFromStore,
} from '@/lib/store';

export async function GET() {
  return NextResponse.json({ players: getAllPlayers() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = registerPlayerInStore({
      username: typeof body.username === 'string' ? body.username : '',
      minecraftUuid:
        typeof body.minecraftUuid === 'string' ? body.minecraftUuid : undefined,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      player: result.player,
      players: result.players,
    });
  } catch {
    return NextResponse.json(
      { error: 'Erro ao processar cadastro do player.' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const uuid = searchParams.get('uuid');

  if (!uuid) {
    return NextResponse.json({ error: 'UUID não informado.' }, { status: 400 });
  }

  const players = removePlayerFromStore(uuid);
  return NextResponse.json({ players });
}