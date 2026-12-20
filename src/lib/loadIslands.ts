import type { IslandConnector, IslandManifest, WorldIndex } from '../types/ecosystem';

export interface LoadedWorld {
  islands: Array<{
    manifest: IslandManifest;
    basePath: string;
  }>;
  connectors: IslandConnector[];
}

export async function loadWorld(): Promise<LoadedWorld> {
  const islandsRoot = `${import.meta.env.BASE_URL}islands`;
  const indexRes = await fetch(`${islandsRoot}/world.json`);
  if (!indexRes.ok) {
    throw new Error(`Failed to load ${islandsRoot}/world.json (${indexRes.status})`);
  }
  const worldIndex: WorldIndex = await indexRes.json();

  const islands = await Promise.all(
    worldIndex.islands.map(async (islandId) => {
      const basePath = `${islandsRoot}/${islandId}`;
      const res = await fetch(`${basePath}/manifest.json`);
      if (!res.ok) {
        throw new Error(`Failed to load ${basePath}/manifest.json (${res.status})`);
      }
      const manifest: IslandManifest = await res.json();
      return { manifest, basePath };
    })
  );

  return {
    islands,
    connectors: worldIndex.connectors ?? [],
  };
}
