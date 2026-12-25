export const builderPreviewStyles = {
  root: "mt-6",
  header: "flex items-center justify-between",
  title: "font-bold",
  widthSwitch: "flex gap-1",
  widthButton: (active: boolean) =>
    `btn-ghost !px-3 !py-1 capitalize ${active ? "!border-brand-500 text-brand-700" : ""}`,
  frame: "mx-auto mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all",
  section: (type: unknown) =>
    type === "hero"
      ? "bg-slate-900 px-8 py-14 text-center text-white"
      : type === "cta"
        ? "bg-brand-600 px-8 py-10 text-center text-white"
        : "px-8 py-10 text-center",
  heading: "text-2xl font-extrabold",
  description: "mx-auto mt-2 max-w-xl opacity-80",
  author: "mt-2 text-sm opacity-70",
  primaryLabel:
    "mt-4 inline-block rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-900",
  empty: "p-8 text-center text-slate-400",
};
