import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  return (
    <div className="card pagination">
      <button
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="btn btn-secondary btn-sm"
      >
        <ChevronLeft size={16} /> Previous
      </button>
      <span className="pagination-info">
        Page <strong>{page}</strong> of {totalPages}
      </span>
      <button
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="btn btn-secondary btn-sm"
      >
        Next <ChevronRight size={16} />
      </button>
    </div>
  );
};

export default Pagination;
