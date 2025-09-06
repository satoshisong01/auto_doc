'use client';
import React, { useRef } from 'react';

// Shadcn/ui 컴포넌트 및 아이콘 import
import { Button } from '@/components/ui/button';
import { FileDown, Eye } from 'lucide-react'; // Eye 아이콘 추가

export default function PreviewPane({ dbRows = [], templateText = '' }) {
  const previewRef = useRef(null);

  const getParentClassName = (row) => {
    if (!row.parent_id) return '';
    const parent = dbRows.find(r => String(r.id) === String(row.parent_id));
    return parent ? parent.class_name : '';
  };

  const regex = /@([^\s\[]+)\s*\[([^\]]*)\]/g;
  let renderedText = templateText.replace(regex, (match, attr, className) => {
    const row = dbRows.find(r => r.attribute === attr && getParentClassName(r) === className && r.description);
    return row ? row.description : match;
  });

  const isTextEmpty = !renderedText.trim();

  // 1. PDF 다운로드 함수
  const handleDownloadPDF = async () => {
    if (!previewRef.current) return;
    
    const jsPDF = (await import('jspdf')).default;
    const html2canvas = (await import('html2canvas')).default;
    
    const offScreenDiv = document.createElement('div');
    offScreenDiv.style.position = 'absolute';
    offScreenDiv.style.left = '-9999px';
    offScreenDiv.style.width = `794px`;
    offScreenDiv.style.padding = '38px';
    offScreenDiv.className = 'prose prose-sm max-w-none bg-white';
    offScreenDiv.innerHTML = renderedText.replace(/\n/g, '<br />');
    document.body.appendChild(offScreenDiv);

    const canvas = await html2canvas(offScreenDiv, { scale: 2 });
    document.body.removeChild(offScreenDiv);

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const ratio = canvas.width / canvas.height;
    const imgWidthInPdf = pdfWidth;
    const imgHeightInPdf = imgWidthInPdf / ratio;
    let heightLeft = imgHeightInPdf;
    let position = 0;
    pdf.addImage(imgData, 'PNG', 0, position, imgWidthInPdf, imgHeightInPdf);
    heightLeft -= pdfHeight;
    while (heightLeft > 0) {
      position = heightLeft - imgHeightInPdf;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidthInPdf, imgHeightInPdf);
      heightLeft -= pdfHeight;
    }
    pdf.save('document.pdf');
  };

  // 2. Excel (.xlsx) 다운로드 함수
  const handleDownloadXLSX = async () => {
    const XLSX = await import('xlsx');
    const data = renderedText.split('\n').map(line => [line]);
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    XLSX.writeFile(workbook, 'document.xlsx');
  };

  return (
    <div className="flex flex-col h-full">
      {/* --- 헤더 (디자인 적용) --- */}
      <div className="flex justify-between items-center p-4 border-b">
        <div className="flex items-center space-x-2">
          <Eye className="h-5 w-5 text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-800">
            미리보기
          </h3>
        </div>
        <div className="flex space-x-2">
          <Button onClick={handleDownloadPDF} disabled={isTextEmpty} variant="outline" size="sm">
            <FileDown className="mr-2 h-4 w-4" />
            PDF
          </Button>
          <Button onClick={handleDownloadXLSX} disabled={isTextEmpty} variant="outline" size="sm">
            <FileDown className="mr-2 h-4 w-4" />
            Excel
          </Button>
        </div>
      </div>
      
      {/* --- 미리보기 콘텐츠 영역 (디자인 적용) --- */}
      <div className="p-4 flex-grow overflow-y-auto bg-slate-50">
        <div 
          ref={previewRef}
          className="prose prose-sm max-w-none p-6 bg-white rounded-md border min-h-full whitespace-pre-wrap"
        >
          {isTextEmpty ? (
            <p className="text-slate-400">미리볼 내용이 없습니다.</p>
          ) : (
            renderedText
          )}
        </div>
      </div>
    </div>
  );
}