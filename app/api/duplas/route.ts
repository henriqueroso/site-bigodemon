import { NextResponse } from 'next/server';
import { createDupla, deleteDupla, getDuplas, setDuplaTipo } from '@/lib/store';

const fail = (err: unknown, msg: string) => {
  console.error(msg, err);
  return NextResponse.json({ error: msg }, { status: 500 });
};

export async function GET() {
  try {
    return NextResponse.json({ duplas: await getDuplas() });
  } catch (err) {
    return fail(err, 'Erro ao carregar duplas.');
  }
}

export async function POST(request: Request) {
  try {
    const b = await request.json();
    const r = await createDupla(String(b.jogador1 ?? ''), String(b.jogador2 ?? ''), typeof b.nome === 'string' ? b.nome : undefined);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
    return NextResponse.json({ duplas: r.duplas });
  } catch (err) {
    return fail(err, 'Erro ao formar a dupla.');
  }
}

// Define o tipo de um integrante: { id, slot: 1 | 2, tipo: string | null }
export async function PATCH(request: Request) {
  try {
    const b = await request.json();
    const slot = b.slot === 2 ? 2 : 1;
    const r = await setDuplaTipo(Number(b.id), slot, typeof b.tipo === 'string' && b.tipo ? b.tipo : null);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
    return NextResponse.json({ duplas: r.duplas });
  } catch (err) {
    return fail(err, 'Erro ao salvar o tipo.');
  }
}

export async function DELETE(request: Request) {
  try {
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!id) return NextResponse.json({ error: 'Dupla não informada.' }, { status: 400 });
    return NextResponse.json({ duplas: await deleteDupla(id) });
  } catch (err) {
    return fail(err, 'Erro ao desfazer a dupla.');
  }
}
