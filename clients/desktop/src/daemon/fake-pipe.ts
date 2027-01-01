/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: fake-pipe.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Pipe, PipeListener } from "@/platform/platform";

type Call = { id: number; method: string; params: [string, unknown] };

/** A pipe whose other end is the test or the story. */
export class FakePipe implements Pipe {
  readonly sent: Call[] = [];
  /** Answers a request by itself, a promise once it is kept; `undefined` leaves it open. */
  reply: (message: string, body: unknown) => unknown = () => undefined;
  private listener: PipeListener | null = null;

  open(listener: PipeListener): void {
    this.listener = listener;
  }

  write(message: string): void {
    const call = JSON.parse(message) as Call;
    const index = this.sent.push(call) - 1;
    const result = this.reply(...call.params);
    if (result instanceof Promise) void result.then((late) => this.answer(index, late));
    else if (result !== undefined) this.answer(index, result);
  }

  async release(): Promise<void> {}

  connect(): void {
    this.listener?.opened();
  }

  disconnect(): void {
    this.listener?.closed();
  }

  event(type: string, body: unknown): void {
    this.receive({ jsonrpc: "2.0", method: "event", params: [type, body] });
  }

  answer(index: number, result: unknown): void {
    this.receive({ jsonrpc: "2.0", id: this.sent[index].id, result });
  }

  refuse(index: number, data: unknown): void {
    this.receive({ jsonrpc: "2.0", id: this.sent[index].id, error: { code: 1003, message: "m", data } });
  }

  private receive(message: unknown): void {
    this.listener?.received(JSON.stringify(message));
  }
}
