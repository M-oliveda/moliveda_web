"use client";

import { Suspense, useRef, useState } from "react";

import { ErrorBoundary } from "@/components/layout/error-boundary";

import type {
  ComponentProps,
  ComponentType,
  LazyExoticComponent,
  RefObject,
} from "react";

/** Props every lazily loaded dialog accepts. */
export interface ILazyDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Where focus returns when the dialog closes: the trigger. */
  readonly finalFocus: RefObject<HTMLElement | null>;
}

export type LazyDialogTriggerProps = Readonly<
  Omit<ComponentProps<"a">, "onClick" | "ref"> & {
    /** Where the link goes without JavaScript, or when the dialog fails. */
    href: string;
    name: string;
    dialog: LazyExoticComponent<ComponentType<ILazyDialogProps>>;
    /** Starts the download of the dialog's code early (hover, focus). */
    preload: () => Promise<unknown>;
  }
>;

type DialogState = "idle" | "open" | "closed";

/**
 * A link that opens a dialog whose code loads on first use, so pages do not
 * ship the dialog runtime up front (MASTERPLAN 4.9). Without JavaScript, or if
 * the dialog's code cannot load, it stays a plain link.
 */
export function LazyDialogTrigger({
  name,
  dialog: Dialog,
  preload,
  children,
  ...anchor
}: LazyDialogTriggerProps): React.JSX.Element {
  const [state, setState] = useState<DialogState>("idle");
  const [failed, setFailed] = useState(false);
  const trigger = useRef<HTMLAnchorElement>(null);

  function warm(): void {
    preload().catch(() => {
      // The click loads it again and the error boundary handles a failure.
    });
  }

  return (
    <>
      <a
        ref={trigger}
        {...anchor}
        aria-haspopup={failed ? undefined : "dialog"}
        aria-expanded={failed ? undefined : state === "open"}
        onPointerEnter={warm}
        onFocus={warm}
        onClick={(event) => {
          if (!failed) {
            event.preventDefault();
            setState("open");
          }
        }}
      >
        {children}
      </a>
      {state === "idle" || failed ? null : (
        <ErrorBoundary
          name={name}
          fallback={null}
          onError={() => {
            setFailed(true);
          }}
        >
          <Suspense fallback={null}>
            <Dialog
              open={state === "open"}
              onOpenChange={(open) => {
                setState(open ? "open" : "closed");
              }}
              finalFocus={trigger}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  );
}
