export const logoStyles = {
  root: "flex items-center gap-2",
  mark: "flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-lg font-black text-white",
  wordmark: (light: boolean) =>
    `text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-slate-900"}`,
};
