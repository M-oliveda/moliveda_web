// Copied from origin-ui_web (release 1.3.1). Changes:
// - explicit return types (lint).

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
