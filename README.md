# Bigodemon — site da Cobblemon League

Next.js + Supabase. Visual pixel-art (Silkscreen / Space Grotesk / Space Mono).

## Rodar

```bash
npm install
npm run dev
```

## Banco

Rode `banco.sql` inteiro no SQL Editor do Supabase (pode rodar várias vezes). Ele cria/atualiza as views usadas pela home:
`ranking` (agora com `especies`), `server_stats`, `top_especies` e `capturas_por_dia`.
Sem elas o site funciona, mas Dex do server, Mais capturados e Recordes ficam vazios.

## Variáveis (.env.local)

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SERVER_IP` (opcional): mostra o IP do servidor no topo do site.

## Pontuação

captura 10 · shiny 250 · lendário/mítico/UB +100 · vitória 15 (selvagem 3) · insígnia 100 · espécie diferente 20.
Ajuste em `computePoints` e `POINTS_RULES_TEXT` (`lib/store.ts`).
