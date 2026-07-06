import { describe, expect, it } from "vitest";
import { createEmptyWorkspace } from "../model";
import {
  createIndexedDbStoryRepository,
  type KeyValueStore,
} from "../store/indexedDbRepository";
import { createEmptyStoryLibrary } from "../store/storyRepository";

function createMemoryStore() {
  const values = new Map<string, unknown>();

  return async (): Promise<KeyValueStore> => ({
    async get<T>(_storeName: string, key: string) {
      return values.get(key) as T | undefined;
    },
    async put<T>(_storeName: string, value: T, key: string) {
      values.set(key, value);
    },
  });
}

describe("createIndexedDbStoryRepository", () => {
  it("returns an empty library when no saved data exists", async () => {
    const repository = createIndexedDbStoryRepository(createMemoryStore());

    const library = await repository.loadLibrary();

    expect(library.workspaces).toHaveLength(1);
    expect(library.workspaces[0]?.meta.title).toBe("未命名故事图谱");
  });

  it("saves and reloads story library data", async () => {
    const repository = createIndexedDbStoryRepository(createMemoryStore());
    const workspace = createEmptyWorkspace("Campaign Alpha");
    workspace.nodes.push({
      id: "node-1",
      kind: "character",
      label: "Mina",
      summary: "A courier who knows too much.",
      tags: ["lead"],
      createdAt: workspace.meta.createdAt,
      updatedAt: workspace.meta.updatedAt,
    });

    const library = createEmptyStoryLibrary();
    library.activeWorkspaceId = workspace.meta.id;
    library.workspaces = [workspace];

    await repository.saveLibrary(library);
    const reloaded = await repository.loadLibrary();

    expect(reloaded.workspaces[0]?.meta.title).toBe("Campaign Alpha");
    expect(reloaded.workspaces[0]?.nodes).toHaveLength(1);
    expect(reloaded.workspaces[0]?.nodes[0]?.label).toBe("Mina");
  });

  it("migrates legacy single-workspace data into a library", async () => {
    const repository = createIndexedDbStoryRepository(async (): Promise<KeyValueStore> => ({
      async get<T>() {
        return {
          meta: { title: "Broken" },
          nodes: "bad",
          edges: null,
        } as T;
      },
      async put() {
        return;
      },
    }));

    const library = await repository.loadLibrary();

    expect(library.workspaces[0]?.meta.title).toBe("Broken");
    expect(library.workspaces[0]?.nodes).toEqual([]);
    expect(library.workspaces[0]?.edges).toEqual([]);
  });
});
