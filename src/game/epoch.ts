/**
 * Geração global do jogo — usada para "resetar o progresso de TODO MUNDO":
 * - saves locais de gerações antigas são apagados no boot (ver src/epoch.ts);
 * - POSTs de ranking sem a geração atual são recusados pelo servidor (409 reset_required);
 * - GETs/ranking só aceitam pontuações enviadas com esta geração.
 *
 * Para fazer outro reset global no futuro: troque o valor abaixo, zere
 * `telemetry/leaderboard.ndjson`, reinicie dev/preview e gere um build novo. Quem já estiver
 * com a página aberta no código antigo para de conseguir postar; ao recarregar, começa do zero.
 */
export const GAME_RESET_EPOCH = '2026-12-25-reset-global-1';

/** Chave local onde o cliente grava a geração em que já aplicou o reset (fora de world-bloom-idle:save). */
export const EPOCH_STORAGE_KEY = 'world-bloom-idle:epoch';

/** Preferências que sobrevivem ao reset global (todo o resto de world-bloom-idle:* é apagado). */
export const GLOBAL_RESET_KEEP_KEYS: readonly string[] = [
  'world-bloom-idle:muted',
  'world-bloom-idle:settings',
];

/** true se o navegador está numa geração diferente da atual (precisa apagar saves/identidade locais). */
export function needsGlobalReset(storedEpoch: string | null | undefined): boolean {
  return storedEpoch !== GAME_RESET_EPOCH;
}
