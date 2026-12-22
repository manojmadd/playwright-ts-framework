import { test } from '@playwright/test';

/**
 * Tiny step logger. Each line goes to the console (visible in CI logs) and is
 * attached to the current test in the HTML report, so a failed test carries its
 * own narrative without opening the trace.
 */
export class Logger {
  private readonly lines: string[] = [];

  constructor(private readonly scope: string) {}

  info(message: string): void {
    const line = `[${new Date().toISOString()}] [${this.scope}] ${message}`;
    this.lines.push(line);
    console.log(line);
  }

  step<T>(title: string, body: () => Promise<T>): Promise<T> {
    this.info(title);
    return test.step(title, body);
  }

  async attach(): Promise<void> {
    if (this.lines.length === 0) return;
    await test.info().attach(`${this.scope}.log`, {
      body: this.lines.join('\n'),
      contentType: 'text/plain',
    });
  }
}
