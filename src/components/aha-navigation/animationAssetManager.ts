type Asset = { src: string; large?: boolean };
type Priority = 0 | 1 | 2; // idle, intent, activation
type Job = { priority: Priority; started: boolean; run: () => Promise<void> };

function createQueue(limit: number) {
  const jobs: Job[] = [];
  let active = 0;
  const pump = () => {
    while (active < limit && jobs.length) {
      jobs.sort((a, b) => b.priority - a.priority);
      const job = jobs.shift()!;
      job.started = true;
      active++;
      void job.run().finally(() => { active--; pump(); });
    }
  };
  return {
    add(job: Job) { jobs.push(job); pump(); },
    promote(job: Job | undefined, priority: Priority) {
      if (job && !job.started) job.priority = Math.max(job.priority, priority) as Priority;
    },
  };
}

type Entry = {
  large: boolean;
  image?: HTMLImageElement;
  download?: Promise<boolean>;
  decode?: Promise<HTMLImageElement | null>;
  downloadJob?: Job;
  decodeJob?: Job;
  ready: boolean;
  expiry?: number;
  retryAt: number;
  priority: Priority;
};

export function createAnimationAssetManager(assets: readonly Asset[]) {
  const entries = new Map<string, Entry>(assets.map(({ src, large }) => [src, { large: !!large, ready: false, retryAt: 0, priority: 0 }]));
  const downloads = createQueue(2);
  const largeDecodes = createQueue(1);
  const lightDecodes = createQueue(1);
  let retainedLarge: Entry | undefined;

  function release(entry: Entry) {
    window.clearTimeout(entry.expiry);
    entry.ready = false;
    entry.image = undefined; // Don't mutate src: the caller may still be displaying this node.
    if (retainedLarge === entry) retainedLarge = undefined;
  }

  function ready(src: string) {
    const entry = entries.get(src);
    return entry?.ready ? entry.image : undefined;
  }

  function pendingDecode(src: string) {
    return entries.get(src)?.decode;
  }

  function download(src: string, priority: Priority = 0): Promise<boolean> {
    const entry = entries.get(src);
    if (!entry || entry.retryAt > Date.now()) return Promise.resolve(false);
    entry.priority = Math.max(entry.priority, priority) as Priority;
    downloads.promote(entry.downloadJob, priority);
    if (entry.image && priority > 0) entry.image.fetchPriority = "high";
    if (entry.download) return entry.download;
    if (entry.image?.naturalWidth) return Promise.resolve(true);

    let resolve!: (loaded: boolean) => void;
    entry.download = new Promise((done) => { resolve = done; });
    entry.downloadJob = { priority, started: false, async run() {
      const image = new Image();
      entry.image = image;
      image.alt = "";
      image.draggable = false;
      image.decoding = "async";
      image.fetchPriority = entry.priority > 0 ? "high" : "low";
      const loaded = await new Promise<boolean>((done) => {
        const timer = window.setTimeout(() => finish(false), 15_000);
        function finish(success: boolean) {
          window.clearTimeout(timer);
          image.onload = image.onerror = null;
          if (!success) image.removeAttribute("src");
          done(success);
        }
        image.onload = () => finish(image.naturalWidth > 0);
        image.onerror = () => finish(false);
        image.src = src;
      });
      entry.download = entry.downloadJob = undefined;
      if (!loaded) {
        release(entry);
        entry.retryAt = Date.now() + 15_000;
      } else if (!entry.decode) {
        // Keep the loaded element briefly; only the HTTP cache is used after expiry.
        entry.expiry = window.setTimeout(() => release(entry), 30_000);
      }
      if (!entry.decode) entry.priority = 0;
      resolve(loaded);
    } };
    const promise = entry.download;
    downloads.add(entry.downloadJob);
    return promise;
  }

  function prepare(src: string, priority: Priority = 0): Promise<HTMLImageElement | null> {
    const entry = entries.get(src);
    if (!entry || entry.retryAt > Date.now()) return Promise.resolve(null);
    if (entry.ready) return Promise.resolve(entry.image ?? null);
    const queue = entry.large ? largeDecodes : lightDecodes;
    if (entry.decode) {
      entry.priority = Math.max(entry.priority, priority) as Priority;
      queue.promote(entry.decodeJob, priority);
      if (entry.download) void download(src, priority);
      return entry.decode;
    }

    entry.decode = (async () => {
      const loaded = await download(src, priority);
      const image = entry.image;
      if (!loaded || !image) return null;
      window.clearTimeout(entry.expiry);
      return new Promise<HTMLImageElement | null>((resolve) => {
        entry.decodeJob = { priority: entry.priority, started: false, async run() {
          try {
            if (typeof image.decode !== "function") { release(entry); resolve(null); return; }
            let timer: number | undefined;
            try {
              await Promise.race([image.decode(), new Promise<never>((_, reject) => {
                timer = window.setTimeout(() => {
                  image.removeAttribute("src");
                  reject(new Error("Image decode timed out"));
                }, 5_000);
              })]);
            } finally {
              window.clearTimeout(timer);
            }
            if (entry.large) {
              if (retainedLarge && retainedLarge !== entry) release(retainedLarge);
              retainedLarge = entry;
            }
            entry.ready = true;
            entry.expiry = window.setTimeout(() => release(entry), entry.large ? 15_000 : 45_000);
            resolve(image);
          } catch {
            release(entry);
            entry.retryAt = Date.now() + 15_000;
            resolve(null);
          }
        } };
        queue.add(entry.decodeJob);
      });
    })().finally(() => {
      entry.decode = entry.decodeJob = undefined;
      entry.priority = 0;
    });
    return entry.decode;
  }

  return { download, pendingDecode, prepare, ready };
}
