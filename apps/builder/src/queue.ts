/**
 * Runs one build at a time. Requests that arrive while a build is running are merged into a single follow-up build,
 * so a burst of edits costs two builds, not twenty.
 */
export interface BuildResult {
  ok: boolean;
  release: string | null;
  reason: string;
  startedAt: string;
  finishedAt: string;
  /** Plain-language problem list when the build was not published. Never contains settings or secrets. */
  problems: string[];
}

export class BuildQueue {
  private running: Promise<void> | null = null;
  private pending: string | null = null;
  private timer: NodeJS.Timeout | null = null;
  last: BuildResult | null = null;

  constructor(
    private readonly build: (reason: string) => Promise<BuildResult>,
    /** Wait this long after a request before starting, so edits made in quick succession share one build. */
    private readonly delayMs: number,
    private readonly onResult: (r: BuildResult) => void = () => undefined,
  ) {}

  get busy(): boolean {
    return this.running !== null || this.timer !== null;
  }

  request(reason: string): void {
    if (this.running) {
      this.pending = reason;
      return;
    }
    this.pending = reason;
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.start();
    }, this.delayMs);
  }

  private start(): void {
    const reason = this.pending ?? "requested";
    this.pending = null;
    this.running = this.build(reason)
      .catch((e: unknown): BuildResult => ({
        ok: false,
        release: null,
        reason,
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        problems: [e instanceof Error ? e.message : "the build failed"],
      }))
      .then((result) => {
        this.last = result;
        this.onResult(result);
        this.running = null;
        if (this.pending !== null) this.request(this.pending);
      });
  }

  /** Resolves when nothing is running or waiting. */
  async idle(): Promise<void> {
    while (this.busy) {
      if (this.running) await this.running;
      else await new Promise((r) => setTimeout(r, 5));
    }
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.pending = null;
  }
}
