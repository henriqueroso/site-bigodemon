'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import type { RegisteredPlayer } from '@/lib/store';

const LOCAL_PLAYERS_KEY = 'cobblemon_registered_players_backup_v1';

export function PlayerRegistry({
  initialPlayers = [],
}: {
  initialPlayers?: RegisteredPlayer[];
}) {
  const router = useRouter();
  const [players, setPlayers] = useState<RegisteredPlayer[]>(initialPlayers);
  const [username, setUsername] = useState('');
  const [minecraftUuid, setMinecraftUuid] = useState('');
  const [premium, setPremium] = useState(true);
  const [skinFile, setSkinFile] = useState<File | null>(null);
  const [skinTarget, setSkinTarget] = useState<string | null>(null);
  const skinInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Sincroniza lista vinda do servidor + backup local do navegador
  useEffect(() => {
    const merged = new Map<string, RegisteredPlayer>();
    for (const p of initialPlayers) {
      merged.set(p.username.toLowerCase(), p);
    }

    try {
      const raw = localStorage.getItem(LOCAL_PLAYERS_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as RegisteredPlayer[];
        if (Array.isArray(saved)) {
          for (const p of saved) {
            if (p?.username && !merged.has(p.username.toLowerCase())) {
              merged.set(p.username.toLowerCase(), p);
            }
          }
        }
      }
    } catch {
      // ignora erro de leitura
    }

    setPlayers(
      Array.from(merged.values()).sort((a, b) =>
        a.username.localeCompare(b.username, 'pt-BR', { sensitivity: 'base' })
      )
    );
  }, [initialPlayers]);

  const saveBackup = (list: RegisteredPlayer[]) => {
    try {
      localStorage.setItem(LOCAL_PLAYERS_KEY, JSON.stringify(list));
    } catch {
      // ignora erro de quota
    }
  };

  const filteredPlayers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return players;
    return players.filter(
      (p) =>
        p.username.toLowerCase().includes(term) ||
        p.minecraft_uuid.toLowerCase().includes(term)
    );
  }, [players, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = username.trim();
    if (!cleanName) {
      setFeedback({ type: 'error', text: 'Digite o nick do Minecraft.' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const body = new FormData();
      body.set('username', cleanName);
      body.set('premium', String(premium));
      if (minecraftUuid.trim()) body.set('minecraftUuid', minecraftUuid.trim());
      if (skinFile) body.set('skin', skinFile);
      const res = await fetch('/api/players', { method: 'POST', body });

      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'Não foi possível cadastrar o jogador.',
        });
        setIsSubmitting(false);
        return;
      }

      setPlayers(data.players);
      saveBackup(data.players);
      setUsername('');
      setMinecraftUuid('');
      setSkinFile(null);
      setPremium(true);
      setFeedback({
        type: 'success',
        text: `Treinador "${data.player.username}" cadastrado com sucesso!`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de conexão ao cadastrar jogador.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (uuid: string) => {
    try {
      const res = await fetch(`/api/players?uuid=${encodeURIComponent(uuid)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        setPlayers(data.players);
        saveBackup(data.players);
        setFeedback({ type: 'success', text: 'Jogador removido do cadastro.' });
        router.refresh();
      }
    } catch {
      setFeedback({ type: 'error', text: 'Erro ao remover jogador.' });
    }
  };

  const uploadSkin = async (file: File | undefined) => {
    const uuid = skinTarget;
    setSkinTarget(null);
    if (skinInputRef.current) skinInputRef.current.value = '';
    if (!file || !uuid) return;
    const body = new FormData();
    body.set('uuid', uuid);
    body.set('skin', file);
    try {
      const res = await fetch('/api/players/skin', { method: 'POST', body });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Não foi possível enviar a skin.' });
        return;
      }
      setPlayers(data.players);
      saveBackup(data.players);
      setFeedback({ type: 'success', text: 'Skin atualizada!' });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', text: 'Erro de conexão ao enviar a skin.' });
    }
  };

  return (
    <section className="px-panel p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b-2 border-[#1F4458] pb-4">
        <div>
          <span className="font-pixel text-[11px] text-[#F2C94C] tracking-[.08em] uppercase">
            TRAINER REGISTRY • LEAGUE ROSTER
          </span>
          <h2 className="px-title text-xl sm:text-2xl mt-1.5">
            Cadastro de Players
          </h2>
          <p className="text-sm text-[#A9C7D2] mt-1">
            Adicione os treinadores da liga para usar nos sorteios de duplas/caixas e vincular estatísticas depois.
          </p>
        </div>

        <span className="font-pixel text-[11px] px-3 py-1.5 bg-[#0D2232] border-2 border-[#2C5A70] text-[#F2C94C] self-start sm:self-auto">
          {players.length} PLAYERS
        </span>
      </div>

      {/* Formulário de Cadastro */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-5">
          <label className="px-label block mb-1.5">
            Nick do Minecraft *
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Ex.: Tubarinhoo"
            className="px-input"
          />
        </div>

        <div className="md:col-span-4">
          <label className="px-label block mb-1.5">
            UUID do Minecraft (opcional)
          </label>
          <input
            type="text"
            value={minecraftUuid}
            onChange={(e) => setMinecraftUuid(e.target.value)}
            placeholder="Gerado automaticamente se vazio"
            className="px-input"
          />
        </div>

        <div className="md:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
          <label className="flex items-center gap-2 text-sm text-[#B8D3DD] cursor-pointer">
            <input
              type="checkbox"
              checked={!premium}
              onChange={(e) => setPremium(!e.target.checked)}
              className="accent-[#F2C94C] w-4 h-4"
            />
            Não tem Minecraft original (conta pirata/offline)
          </label>
          <div className="flex items-center gap-2">
            <label className="px-label shrink-0">Skin (.png 64x64)</label>
            <input
              type="file"
              accept="image/png"
              onChange={(e) => setSkinFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-[#A9C7D2] file:mr-2 file:border-0 file:bg-[#F2C94C] file:px-3 file:py-1.5 file:text-[#0B1A26] file:font-pixel file:cursor-pointer cursor-pointer"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-btn px-btn-gold w-full min-h-11"
          >
            {isSubmitting ? 'SALVANDO...' : '+ CADASTRAR'}
          </button>
        </div>
      </form>

      <input
        ref={skinInputRef}
        type="file"
        accept="image/png"
        className="hidden"
        onChange={(e) => uploadSkin(e.target.files?.[0])}
      />

      {feedback && (
        <div
          className={`px-4 py-2.5 text-sm font-semibold border-2 ${
            feedback.type === 'success'
              ? 'bg-[#0E2A20] border-[#2E6A45] text-[#9BE7A8]'
              : 'bg-[#2A1215] border-[#8A3A34] text-[#F0A39C]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Lista de Treinadores Cadastrados */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-pixel text-xs text-[#B8D3DD]">
            TREINADORES CADASTRADOS ({filteredPlayers.length})
          </h3>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por nick ou UUID..."
            className="px-input sm:w-64 py-1.5! text-xs!"
          />
        </div>

        {filteredPlayers.length === 0 ? (
          <div className="text-center py-10 text-sm text-[#8FB3C2] border-2 border-dashed border-[#2C5A70]">
            Nenhum jogador encontrado. Cadastre um nick acima.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredPlayers.map((player) => (
              <div
                key={player.minecraft_uuid}
                className="px-card p-3.5 flex items-center justify-between gap-3"
              >
                <Link
                  href={`/player/${player.minecraft_uuid}`}
                  className="flex items-center gap-3 min-w-0 group"
                >
                  <PlayerAvatar
                    username={player.username}
                    skinUrl={player.skinUrl}
                    size={40}
                    className="w-10 h-10 rounded-none! shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-white group-hover:text-[#F2C94C] truncate">
                      {player.username}
                    </p>
                    <p className="text-[11px] font-mono text-[#8FB3C2] truncate">
                      {player.minecraft_uuid}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setSkinTarget(player.minecraft_uuid);
                    skinInputRef.current?.click();
                  }}
                  className="px-btn min-h-8! px-2.5! text-[11px]! shrink-0"
                  title="Enviar/trocar skin (.png)"
                >
                  Skin
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(player.minecraft_uuid)}
                  className="px-btn px-btn-danger min-h-8! px-2.5! text-[11px]! shrink-0"
                  title="Remover jogador"
                >
                  Remover
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}