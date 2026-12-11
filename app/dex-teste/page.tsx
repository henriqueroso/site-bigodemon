import { SiteShell } from '@/components/SiteShell';
import { BigodedexTesteView } from '@/components/BigodedexTesteView';
import { getAllPlayers, getDuplas } from '@/lib/store';

export default async function DexTestePage() {
  const [players, duplas] = await Promise.all([getAllPlayers(), getDuplas()]);

  return (
    <SiteShell active="dex" liveLabel="TESTE BIGODEDEX">
      <main className="max-w-[1320px] mx-auto px-5 sm:px-9 pt-11 pb-14">
        <BigodedexTesteView players={players} duplas={duplas} />
      </main>
    </SiteShell>
  );
}