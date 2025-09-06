// app/page.js

'use client';
import React, { useState, useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

// 컴포넌트 import
import DbComponentTree from './components/DbComponentTree';
import TemplateEditor from './components/TemplateEditor';
import PreviewPane from './components/PreviewPane';
import { Toaster } from "@/components/ui/toaster";

// 화면 분할 라이브러리 import
import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
} from "react-resizable-panels";

export default function Home() {
  const [dbRows, setDbRows] = useState([]);
  const [templateText, setTemplateText] = useState('');

  // fetchData, handleInsertAttribute 등 기존 함수들은 그대로 유지합니다.
  const fetchData = useCallback(async () => {
    const { data, error } = await supabase.from('autodoc').select('*');
    if (!error) {
      setDbRows(data);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleInsertAttribute = (row) => {
    const parent = dbRows.find(r => String(r.id) === String(row.parent_id));
    const className = parent ? parent.class_name : '';
    const insertText = `@${row.attribute} [${className}]`;
    setTemplateText(prev => (prev ? prev.trim() + ' ' + insertText : insertText));
  };
  
  return (
    // 전체 화면을 차지하도록 PanelGroup 설정
    <PanelGroup direction="horizontal" className="w-screen h-screen">
      {/* 1. DB 컴포넌트 트리뷰 패널 */}
      <Panel defaultSize={25} minSize={15}>
        <div className="h-full overflow-y-auto border-r">
          <DbComponentTree
            onSelectAttribute={handleInsertAttribute}
            refreshData={fetchData}
          />
        </div>
      </Panel>

      {/* 크기 조절 핸들 (구분선) */}
      <PanelResizeHandle className="w-2 bg-gray-200 hover:bg-blue-500 transition-colors" />

      {/* 2. 템플릿 에디터 패널 */}
      <Panel defaultSize={45} minSize={20}>
        <div className="h-full overflow-y-auto border-r">
          <TemplateEditor
            value={templateText}
            onChange={setTemplateText}
            dbRows={dbRows}
          />
        </div>
      </Panel>
      
      {/* 크기 조절 핸들 (구분선) */}
      <PanelResizeHandle className="w-2 bg-gray-200 hover:bg-blue-500 transition-colors" />

      {/* 3. 미리보기 패널 */}
      <Panel defaultSize={30} minSize={20}>
        <div className="h-full overflow-y-auto">
          <PreviewPane
            dbRows={dbRows}
            templateText={templateText}
          />
        </div>
      </Panel>

      {/* Toast(알림) 컴포넌트는 레이아웃 밖에 위치 */}
      <Toaster />
    </PanelGroup>
  );
}