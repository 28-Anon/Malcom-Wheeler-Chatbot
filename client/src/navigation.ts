export const titles = { account: "Account", settings: "Settings", appearance: "Appearance", privacy: "Privacy policy" };
export function isReaderView(view: unknown): view is ReaderView {
  return typeof view === "string" && Object.hasOwn(titles, view);
}

export type ReaderView = keyof typeof titles;
export type DeskView = "cover" | "interview" | "messages" | "notebook" | ReaderView;
