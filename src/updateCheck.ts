// Aviso de "nova versão disponível": compara o build desta página com o `version.json`
// servido pelo Vite (dev/preview). Quando um build novo é publicado, o jogador vê o botão
// para recarregar (F5) sem perder o save.

export const UPDATE_POLL_MS = 20_000;

/** ID do build embutido nesta página (string vazia se ausente, ex.: em testes). */
export const APP_BUILD_ID: string = typeof __APP_BUILD__ === 'string' ? __APP_BUILD__ : '';

/** true quando o servidor está servindo um build diferente desta página. */
export function isUpdateAvailable(currentBuildId: string, remoteBuildId: unknown): boolean {
  return (
    typeof currentBuildId === 'string' &&
    currentBuildId.length > 0 &&
    typeof remoteBuildId === 'string' &&
    remoteBuildId.length > 0 &&
    remoteBuildId !== currentBuildId
  );
}

/** Extrai o buildId de `{ buildId }` vindo de version.json (null se inválido). */
export function readBuildId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const buildId = (payload as { buildId?: unknown }).buildId;
  return typeof buildId === 'string' && buildId.length > 0 ? buildId : null;
}

/** Busca `./version.json` sem cache; qualquer falha de rede é silenciosa (retorna null). */
export async function fetchRemoteBuildId(): Promise<string | null> {
  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return readBuildId(await res.json());
  } catch {
    return null;
  }
}
