import { vi } from "vitest";

import type {
  ITurnstile,
  ITurnstileRenderOptions,
} from "@/features/contact/turnstile/turnstile-widget";

import type { Mock } from "vitest";

export interface IFakeTurnstile {
  readonly render: Mock<ITurnstile["render"]>;
  readonly reset: Mock<ITurnstile["reset"]>;
  readonly remove: Mock<ITurnstile["remove"]>;
  /** The options of the last `render` call. */
  readonly options: () => ITurnstileRenderOptions;
}

/**
 * Installs a fake Turnstile API on `window`, as Cloudflare's script would.
 * With `token`, the widget solves itself as soon as it renders.
 */
export function installFakeTurnstile(token?: string): IFakeTurnstile {
  let last: ITurnstileRenderOptions | undefined;
  const fake: IFakeTurnstile = {
    render: vi.fn(
      (_container: HTMLElement, options: ITurnstileRenderOptions) => {
        last = options;
        if (token !== undefined) {
          queueMicrotask(() => {
            options.callback(token);
          });
        }
        return "widget-1";
      }
    ),
    reset: vi.fn<ITurnstile["reset"]>(() => {
      if (token !== undefined && last !== undefined) {
        const options = last;
        queueMicrotask(() => {
          options.callback(token);
        });
      }
    }),
    remove: vi.fn<ITurnstile["remove"]>(),
    options: () => {
      if (last === undefined) {
        throw new Error("Turnstile was not rendered");
      }
      return last;
    },
  };
  (window as unknown as { turnstile?: ITurnstile }).turnstile = fake;
  return fake;
}

export function removeFakeTurnstile(): void {
  delete (window as unknown as { turnstile?: ITurnstile }).turnstile;
}
