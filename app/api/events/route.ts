import { NextResponse } from 'next/server';
import { getRecentEvents } from '@/lib/store';

export const dynamic = 'force-dynamic';

// Os eventos entram direto no Supabase, enviados pelo mod do servidor.
// Este endpoint só lê (o POST antigo foi removido: qualquer um poderia forjar eventos).
export async function GET() {
  try {
    return NextResponse.json({ events: await getRecentEvents(25) });
  } catch (err) {
    console.error('Erro ao buscar eventos:', err);
    return NextResponse.json({ error: 'Erro ao carregar eventos.' }, { status: 500 });
  }
}
