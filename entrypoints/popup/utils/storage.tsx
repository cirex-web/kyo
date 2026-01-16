import { StorageSchema } from "@/entrypoints/types/storage";
import { createContext } from "react";
import { browser } from "wxt/browser";

type StorageKeys = keyof StorageSchema;

class Subscriber {
  notify: () => void;
  key: StorageKeys;
  constructor(key: StorageKeys, notify: () => void) {
    this.notify = notify;
    this.key = key;
  }
}
type UpdateDataSignature = <K extends keyof StorageSchema["frontendData"]>(
  key: K,
  data:
    | StorageSchema["frontendData"][K]
    | ((
        prevData: StorageSchema["frontendData"][K]
      ) => StorageSchema["frontendData"][K])
) => void;
const StorageClientContext = createContext<{
  storageClient: StorageClient;
  updateData: UpdateDataSignature;
} | null>(null);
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
  const updateData: UpdateDataSignature = (key, data) => {
    if (storageClient.storageData === undefined)
      throw new Error("Expected storage to be defined!");
    browser.storage.local.set({
      frontendData: {
        ...storageClient.storageData.frontendData,
        [key]:
          typeof data === "function"
            ? data(storageClient.storageData["frontendData"][key])
            : data,
      },
    });
  };
  return (
    <StorageClientContext.Provider value={{ storageClient, updateData }}>
      {loaded && <div>{children}</div>}
    </StorageClientContext.Provider>
  );
}

export function useStorage<K extends StorageKeys>(key: K) {
  const [_, setCounter] = useState(0);
  const subscriber = useRef(
    new Subscriber(key, () => setCounter((x) => x + 1))
  );
  const ctx = useContext(StorageClientContext);
  if (ctx === null)
    throw new Error("Did you wrap this call in a storage provider?");
  useEffect(() => {
    ctx.storageClient.subscribers.push(subscriber.current);

    return () => {
      ctx.storageClient.subscribers = ctx.storageClient.subscribers.filter(
        (s) => s !== subscriber.current
      );
    };
  }, []);
  if (ctx.storageClient.storageData === undefined)
    throw new Error(
      "Expected hook to only be rendered after initial storage load!"
    );
  return ctx.storageClient.storageData[key]; // elements that use this hook are only rendered when storage is loaded!
}
export function useStorageSetter() {
  const ctx = useContext(StorageClientContext);
  if (ctx === null)
    throw new Error("Did you wrap this call in a storage provider?");
  return ctx.updateData;
}
