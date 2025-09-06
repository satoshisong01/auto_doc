'use client';
import React, { useState, useEffect } from 'react';
import MDEditor from '@uiw/react-md-editor';
import '@uiw/react-md-editor/markdown-editor.css';

export default function TemplateEditor({ value, onChange, dbRows, onSelectAttribute }) {
  const [inputValue, setInputValue] = useState(value || '');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filteredList, setFilteredList] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0); // 자동완성 키보드 인덱스

  const getParentClassName = (row) => {
    if (!row.parent_id) return '';
    const parent = dbRows.find(r => String(r.id) === String(row.parent_id));
    return parent ? parent.class_name : '';
  };

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const handleChange = (val) => {
    setInputValue(val);
    onChange(val);
    const match = val.match(/@(\S*)$/);
    setSearchKeyword(match ? match[1] : '');
    setSelectedIndex(0); // 입력 변경 시 인덱스 초기화
  };

  useEffect(() => {
    if (searchKeyword.length > 0 && dbRows && dbRows.length > 0) {
      const filtered = dbRows
        .filter(row => row.attribute && row.attribute.startsWith(searchKeyword))
        .sort((a, b) => {
          const left = typeof a.sort_order === 'number' ? a.sort_order : 999;
          const right = typeof b.sort_order === 'number' ? b.sort_order : 999;
          return left - right;
        })
        .map(row => ({
          id: row.id,
          attribute: row.attribute,
          className: getParentClassName(row),
          description: row.description,
        }));
      setFilteredList(filtered);
    } else {
      setFilteredList([]);
    }
  }, [searchKeyword, dbRows]);

  // 후보 선택 핸들러
  const handleSelect = (item) => {
    const insertText = `@${item.attribute} [${item.className}]`;
    const newValue = inputValue.replace(/@(\S*)$/, insertText);
    setInputValue(newValue);
    onChange(newValue);
    onSelectAttribute && onSelectAttribute({ attribute: item.attribute, className: item.className });
    setSearchKeyword('');
    setFilteredList([]);
    setSelectedIndex(0);
  };

  // 키보드 입력 처리
  const handleKeyDown = (e) => {
    if (filteredList.length > 0 && searchKeyword.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(idx => Math.min(idx + 1, filteredList.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(idx => Math.max(idx - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSelect(filteredList[selectedIndex]);
      }
    }
  };

  // 하단 프리뷰 하이라이트
  const renderCustomPreview = (text) => {
    if (typeof text !== 'string' || text.length === 0) return null;
    const regex = /@([^\s\[]+)\s*\[([^\]]*)\]/g;
    let lastIndex = 0;
    const result = [];
    let match;
    while ((match = regex.exec(text))) {
      result.push(text.substring(lastIndex, match.index));
      result.push(
        <span
          key={match.index}
          style={{
            fontWeight: 'bold',
            backgroundColor: '#fff5cc',
            color: '#d18b00',
            borderRadius: 4,
            padding: '1px 6px',
            whiteSpace: 'nowrap',
          }}
        >
          {match[0]}
        </span>
      );
      lastIndex = match.index + match[0].length;
    }
    result.push(text.substring(lastIndex));
    return result;
  };

  return (
    <div style={{ position: 'relative', padding: 16 }} tabIndex={0} onKeyDown={handleKeyDown}>
      <MDEditor height={400} value={inputValue} onChange={handleChange} preview="edit" visibleDragbar={false} />
      <div
        style={{
          marginTop: 24,
          backgroundColor: '#f9f9f9',
          padding: 12,
          borderRadius: 6,
          border: '1px solid #ddd',
          minHeight: 40,
          fontSize: 18,
          whiteSpace: 'pre-wrap',
        }}
      >
        {renderCustomPreview(inputValue)}
      </div>
      {filteredList.length > 0 && (
        <ul
          style={{
            position: 'absolute',
            top: 60,
            left: 16,
            backgroundColor: '#fff',
            border: '1px solid #ccc',
            margin: 0,
            padding: 0,
            listStyle: 'none',
            maxHeight: 150,
            overflowY: 'auto',
            width: 300,
            zIndex: 9999,
            cursor: 'pointer',
          }}
        >
          {filteredList.map((item, idx) => (
            <li
              key={item.id}
              style={{
                padding: 8,
                backgroundColor: selectedIndex === idx ? '#e6f7ff' : '#fff',
                fontWeight: selectedIndex === idx ? 'bold' : 'normal',
                color: selectedIndex === idx ? '#096dd9' : 'inherit',
              }}
              onMouseEnter={() => setSelectedIndex(idx)}
              onClick={() => handleSelect(item)}
            >
              <strong>{item.attribute}</strong>{' '}
              <span style={{ color: '#009' }}>[{item.className}]</span>{' '}
              <span style={{ color: '#aaa', marginLeft: 8 }}>
                {item.description ? item.description.slice(0, 20) + '...' : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
