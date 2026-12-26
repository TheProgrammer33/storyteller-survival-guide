// Shared empty values, so `useLive(...) ?? none` keeps the same reference between renders and memo hooks don't rerun.
export const none: never[] = [];
export const noRecord: Record<string, never> = {};
