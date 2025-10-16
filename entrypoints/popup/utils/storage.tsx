import { StorageSchema } from "@/entrypoints/types/storage";
import { createContext } from "react";
import { browser } from "wxt/browser";
import { motion } from "motion/react";
type StorageKeys = keyof StorageSchema;

class Subscriber {
  notify: () => void;
  key: StorageKeys;
  constructor(key: StorageKeys, notify: () => void) {
    this.notify = notify;
    this.key = key;
  }
}
const StorageClientContext = createContext<StorageClient | null>(null);
export class StorageClient {
  storageData: StorageSchema | undefined = undefined;
  subscribers: Subscriber[] = [];
}

export function StorageProvider({
  children,
  storageClient,
}: {
  children: React.ReactNode;
  storageClient: StorageClient;
}) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    browser.storage.local.get(null).then((data) => {
      storageClient.storageData = StorageSchema.parse(data);
      setLoaded(true);
      for (const s of storageClient.subscribers) s.notify(); // technically we don't need this since we force a re-render on everything anyways
    });

    browser.storage.local.onChanged.addListener((changes) => {
      for (const [key, val] of Object.entries(changes)) {
        storageClient.storageData = StorageSchema.parse({
          ...storageClient.storageData,
          [key]: val.newValue,
        });
        for (const s of storageClient.subscribers) {
          if (s.key === key) s.notify();
        }
      }
    });
  }, []);
  return (
    <StorageClientContext.Provider value={storageClient}>
      {loaded && <div>{children}</div>}
    </StorageClientContext.Provider>
  );
}

export function useStorage<K extends StorageKeys>(key: K) {
  const [_, setCounter] = useState(0);
  const subscriber = useRef(
    new Subscriber(key, () => setCounter((x) => x + 1))
  );
  const storageClient = useContext(StorageClientContext);
  if (storageClient === null)
    throw new Error("Did you wrap this call in a storage provider?");
  useEffect(() => {
    storageClient.subscribers.push(subscriber.current);

    return () => {
      storageClient.subscribers = storageClient.subscribers.filter(
        (s) => s !== subscriber.current
      );
    };
  }, []);
  if (storageClient.storageData === undefined)
    throw new Error(
      "Expected hook to only be rendered after initial storage load!"
    );
  return storageClient.storageData[key]; // elements that use this hook are only rendered when storage is loaded!
}
