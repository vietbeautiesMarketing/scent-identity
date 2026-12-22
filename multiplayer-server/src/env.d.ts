// The Worker reuses pure game code from ../../src (scoring, validation, word filter).
// One helper there touches these browser/Vite globals in dev only; the Worker never calls it.
interface ImportMeta {
  readonly env: { readonly DEV?: boolean };
}
declare const localStorage: { getItem(key: string): string | null } | undefined;
