import React from 'react';
import { Search } from 'lucide-react';

const SearchInput = ({ value, onChange, placeholder = 'Search...', style, className = '' }) => (
  <div className={`search-input-wrapper ${className}`} style={style}>
    <Search size={16} />
    <input
      type="text"
      className="search-input"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
    />
  </div>
);

export default SearchInput;
