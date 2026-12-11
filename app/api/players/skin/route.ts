import { NextResponse } from 'next/server';
import { getAllPlayers, removeSkin, saveSkin } from '@/lib/store';

// Troca a skin de um player já cadastrado
export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const uuid = form.get('uuid');
    const skin = form.get('skin');
    if (typeof uuid !== 'string' || !(skin instanceof File)) {
      return NextResponse.json({ error: 'Informe o player e o arquivo da skin.' }, { status: 400 });
    }
    const result = await saveSkin(uuid, skin);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json({ players: await getAllPlayers() });
  } catch (err) {
    console.error('Erro ao salvar skin:', err);
    return NextResponse.json({ error: 'Erro ao salvar a skin.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const uuid = new URL(request.url).searchParams.get('uuid');
    if (!uuid) return NextResponse.json({ error: 'UUID não informado.' }, { status: 400 });
    await removeSkin(uuid);
    return NextResponse.json({ players: await getAllPlayers() });
  } catch (err) {
    console.error('Erro ao remover skin:', err);
    return NextResponse.json({ error: 'Erro ao remover a skin.' }, { status: 500 });
  }
}
