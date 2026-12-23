export type ChatD1RunResult = {
  success?: boolean;
  meta?: {
    changes?: number;
  };
};

export interface ChatD1Statement {
  bind(...values: (string | number | null)[]): ChatD1Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<ChatD1RunResult>;
}

export interface ChatD1Database {
  prepare(query: string): ChatD1Statement;
}
