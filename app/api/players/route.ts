import { NextResponse } from 'next/server';
import {
  getAllPlayers,
  registerPlayerInStore,
  removePlayerFromStore,
} from '@/lib/store';

export async function GET() {
  try {
    const players = await getAllPlayers();
    return NextResponse.json({ players });
  } catch (err) {
    console.error('Erro ao buscar players:', err);
    return NextResponse.json(
      { error: 'Erro ao carregar players do banco de dados.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const str = (k: string) => (typeof form.get(k) === 'string' ? (form.get(k) as string) : '');
    const skin = form.get('skin');
    const result = await registerPlayerInStore({
      username: str('username'),
      minecraftUuid: str('minecraftUuid') || undefined,
      premium: str('premium') !== 'false',
      skin: skin instanceof File ? skin : null,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      player: result.player,
      players: result.players,
    });
  } catch (err) {
    console.error('Erro ao cadastrar player:', err);
    return NextResponse.json(
      { error: 'Erro ao processar cadastro do player.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uuid = searchParams.get('uuid');

    if (!uuid) {
      return NextResponse.json({ error: 'UUID não informado.' }, { status: 400 });
    }

    const players = await removePlayerFromStore(uuid);
    return NextResponse.json({ players });
  } catch (err) {
    console.error('Erro ao remover player:', err);
    return NextResponse.json(
      { error: 'Erro ao remover player do banco de dados.' },
      { status: 500 }
    );
  }
}