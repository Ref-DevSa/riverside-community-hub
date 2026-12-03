interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  label: string;
}

export function Pagination({ page, limit, total, onPageChange, label }: PaginationProps) {
  const pages = Math.max(Math.ceil(total / limit), 1);
  if (total <= limit) return null;

  return (
    <nav aria-label={label} className="flex items-center justify-between gap-3 p-4 text-sm">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="rounded-full border border-line-strong bg-surface px-4 py-2 font-semibold hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
      >
        Previous
      </button>
      <span aria-live="polite">
        Page {page} of {pages}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pages}
        className="rounded-full border border-line-strong bg-surface px-4 py-2 font-semibold hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
      >
        Next
      </button>
    </nav>
  );
}
