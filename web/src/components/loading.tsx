export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="p-8 text-center text-sm text-slate-500" role="status">
      {label}
    </p>
  );
}
