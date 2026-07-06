import {
  type StoryWorkspace,
} from "../model";
import {
  createEmptyStoryLibrary,
  normalizeStoryLibrary,
  type StoryLibrary,
  type StoryRepository,
} from "./storyRepository";

const DB_NAME = "story-graph-writing-tool";
const STORE_NAME = "workspace";
const WORKSPACE_KEY = "primary";
const DB_VERSION = 1;

export type KeyValueStore = {
  get<T>(storeName: string, key: string): Promise<T | undefined>;
  put<T>(storeName: string, value: T, key: string): Promise<void>;
};

async function openIndexedDbStore(): Promise<KeyValueStore> {
  if (typeof indexedDB === "undefined") {
    throw new Error("IndexedDB is not available in this environment.");
  }

  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  function withStore<T>(
    mode: IDBTransactionMode,
    task: (store: IDBObjectStore, resolve: (value: T) => void, reject: (reason?: unknown) => void) => void
  ) {
    return new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(STORE_NAME);
      task(store, resolve, reject);
    });
  }

  return {
    get: async <T>(storeName: string, key: string) => {
      if (storeName !== STORE_NAME) {
        throw new Error(`Unknown store requested: ${storeName}`);
      }

      return withStore<T | undefined>("readonly", (store, resolve, reject) => {
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result as T | undefined);
        request.onerror = () => reject(request.error);
      });
    },
    put: async <T>(storeName: string, value: T, key: string) => {
      if (storeName !== STORE_NAME) {
        throw new Error(`Unknown store requested: ${storeName}`);
      }

      await withStore<void>("readwrite", (store, resolve, reject) => {
        const request = store.put(value, key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    },
  };
}

export function createIndexedDbStoryRepository(
  createStore: () => Promise<KeyValueStore> = openIndexedDbStore
): StoryRepository {
  return {
    async loadLibrary() {
      const store = await createStore();
      const library = await store.get<StoryLibrary | StoryWorkspace>(STORE_NAME, WORKSPACE_KEY);
      return library ? normalizeStoryLibrary(library) : createEmptyStoryLibrary();
    },
    async saveLibrary(library) {
      const store = await createStore();
      await store.put(STORE_NAME, normalizeStoryLibrary(library), WORKSPACE_KEY);
    },
  };
}
