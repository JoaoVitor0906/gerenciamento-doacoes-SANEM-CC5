"use client";

import styles from "./PaginationControls.module.css";

const PAGE_SIZES = [10, 20, 50, 100];

export default function PaginationControls({
  pageInfo,
  loading = false,
  itemLabel = "registros",
  onPageChange,
  onPageSizeChange,
}) {
  const { number, size, totalPages, totalElements } = pageInfo;
  const hasPages = totalPages > 0;
  const firstItem = totalElements === 0 ? 0 : number * size + 1;
  const lastItem = Math.min((number + 1) * size, totalElements);

  return (
    <nav className={styles.controls} aria-label="Paginação">
      <span className={styles.summary} aria-live="polite">
        {totalElements === 0
          ? `0 ${itemLabel}`
          : `${firstItem}–${lastItem} de ${totalElements} ${itemLabel}`}
      </span>

      <label className={styles.control}>
        <span>Por página</span>
        <select
          aria-label="Quantidade por página"
          value={size}
          disabled={loading}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {PAGE_SIZES.map((pageSize) => (
            <option key={pageSize} value={pageSize}>{pageSize}</option>
          ))}
        </select>
      </label>

      <div className={styles.navigation}>
        <button type="button" onClick={() => onPageChange(0)} disabled={loading || !hasPages || number === 0} aria-label="Primeira página">
          «
        </button>
        <button type="button" onClick={() => onPageChange(number - 1)} disabled={loading || !hasPages || number === 0}>
          Anterior
        </button>
        <label className={styles.control}>
          <span>Página</span>
          <select
            aria-label="Página ativa"
            value={hasPages ? number : ""}
            disabled={loading || !hasPages}
            onChange={(event) => onPageChange(Number(event.target.value))}
          >
            {!hasPages ? <option value="">0</option> : Array.from({ length: totalPages }, (_, page) => (
              <option key={page} value={page}>{page + 1}</option>
            ))}
          </select>
          <span>de {totalPages}</span>
        </label>
        <button type="button" onClick={() => onPageChange(number + 1)} disabled={loading || !hasPages || number >= totalPages - 1}>
          Próxima
        </button>
        <button type="button" onClick={() => onPageChange(totalPages - 1)} disabled={loading || !hasPages || number >= totalPages - 1} aria-label="Última página">
          »
        </button>
      </div>
    </nav>
  );
}
