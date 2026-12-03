"use client";

import { useEffect, useEffectEvent, useImperativeHandle, useRef } from "react";

import { TURNSTILE_ACTION } from "@/features/contact/turnstile/turnstile-action";

import type { Ref } from "react";

/** Explicit rendering: the widget appears only with the form (MASTERPLAN 4.9). */
export const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/**
 * Cloudflare's documented test site key that always passes
 * (developers.cloudflare.com/turnstile/troubleshooting/testing/), used when
 * the build has no `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (local runs and CI).
 */
export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";

// The part of Cloudflare's client API this site uses
// (developers.cloudflare.com/turnstile/get-started/client-side-rendering/).
export interface ITurnstileRenderOptions {
  readonly sitekey: string;
  readonly action: string;
  readonly theme: "light" | "dark" | "auto";
  readonly language: string;
  readonly size: "normal" | "compact" | "flexible";
  readonly "refresh-expired": "auto" | "manual" | "never";
  readonly callback: (token: string) => void;
  readonly "expired-callback": () => void;
  readonly "error-callback": (code: string) => void;
}

export interface ITurnstile {
  render(container: HTMLElement, options: ITurnstileRenderOptions): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

interface IWindowWithTurnstile {
  turnstile?: ITurnstile;
}

/** The API the script installs on `window`, once loaded. */
export function turnstileApi(): ITurnstile | undefined {
  return (window as unknown as IWindowWithTurnstile).turnstile;
}

let scriptPromise: Promise<ITurnstile> | undefined;

/** Loads Cloudflare's script once per page; a failed load can be retried. */
export function loadTurnstile(): Promise<ITurnstile> {
  const loaded = turnstileApi();
  if (loaded !== undefined) {
    return Promise.resolve(loaded);
  }
  scriptPromise ??= new Promise<ITurnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.addEventListener("load", () => {
      const api = turnstileApi();
      if (api === undefined) {
        reject(new Error("Turnstile did not load"));
      } else {
        resolve(api);
      }
    });
    script.addEventListener("error", () => {
      reject(new Error("Turnstile did not load"));
    });
    document.head.append(script);
  }).catch((error: unknown) => {
    scriptPromise = undefined;
    throw error;
  });
  return scriptPromise;
}

/** Test hook: forget the cached script promise. */
export function resetTurnstileLoader(): void {
  scriptPromise = undefined;
}

export interface ITurnstileHandle {
  /** New challenge: a token is single-use and dies after any server check. */
  reset(): void;
}

export type TurnstileWidgetProps = Readonly<{
  ref?: Ref<ITurnstileHandle>;
  siteKey: string;
  language: string;
  label: string;
  onToken: (token: string | undefined) => void;
  /** The script or the widget failed; the form offers the email instead. */
  onError: () => void;
}>;

/**
 * Cloudflare Turnstile in the contact form. Tokens expire after 300 s, so the
 * widget refreshes itself and the form clears its token meanwhile.
 */
export function TurnstileWidget({
  ref,
  siteKey,
  language,
  label,
  onToken,
  onError,
}: TurnstileWidgetProps): React.JSX.Element {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: ITurnstile; id: string }>(undefined);
  // The widget's callbacks always see the latest props without re-rendering it.
  const handleToken = useEffectEvent((token: string | undefined) => {
    onToken(token);
  });
  const handleError = useEffectEvent(() => {
    onError();
  });

  useImperativeHandle(ref, () => ({
    reset() {
      onToken(undefined);
      if (widget.current !== undefined) {
        widget.current.api.reset(widget.current.id);
      }
    },
  }));

  useEffect(() => {
    let cancelled = false;
    loadTurnstile().then(
      (api) => {
        if (cancelled || container.current === null) {
          return;
        }
        const id = api.render(container.current, {
          sitekey: siteKey,
          action: TURNSTILE_ACTION,
          theme: "auto",
          language,
          size: "flexible",
          "refresh-expired": "auto",
          callback: (token) => {
            handleToken(token);
          },
          "expired-callback": () => {
            handleToken(undefined);
          },
          "error-callback": () => {
            handleToken(undefined);
            handleError();
          },
        });
        widget.current = { api, id };
      },
      () => {
        if (!cancelled) {
          handleError();
        }
      }
    );
    return () => {
      cancelled = true;
      if (widget.current !== undefined) {
        widget.current.api.remove(widget.current.id);
        widget.current = undefined;
      }
    };
  }, [siteKey, language]);

  return (
    <div
      ref={container}
      role="group"
      aria-label={label}
      className="min-h-16"
    />
  );
}
