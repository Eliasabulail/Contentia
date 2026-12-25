export const statusBadgeStyles = {
  badge: (published: boolean) =>
    `rounded-full px-3 py-1 text-xs font-bold ${published ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`,
};
