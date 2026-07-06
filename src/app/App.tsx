import { useEffect, useState } from "react";
import { AppShell } from "./layout/AppShell";
import {
  createIndexedDbStoryRepository,
} from "../features/story/store/indexedDbRepository";
import type { StoryRepository } from "../features/story/store/storyRepository";
import { createStoryStore, type StoryStore } from "../features/story/store/storyStore";

function createRepository(): StoryRepository {
  return createIndexedDbStoryRepository();
}

export function App() {
  const [store] = useState<StoryStore>(() => createStoryStore(createRepository()));

  useEffect(() => {
    void store.load();
  }, [store]);

  return <AppShell store={store} />;
}
