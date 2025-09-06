'use client';
import React, { useEffect, useState } from 'react';
import { ChevronRight, MoreVertical, Plus, Edit, Trash2 ,Component  } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

// Shadcn/ui 컴포넌트들을 import 합니다.
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";

// 재귀적으로 트리 노드를 렌더링하는 컴포넌트
const TreeNode = ({ node, onNodeSelect, onAction }) => {
  const isBlock = node.type === 'block';
  const hasChildren = node.children && node.children.length > 0;

  return (
    <Collapsible defaultOpen={true}>
      <div className="flex items-center space-x-2 p-1 rounded-md hover:bg-accent">
        {hasChildren ? (
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-9 p-0">
              <ChevronRight className="h-4 w-4 transition-transform duration-200 ui-open:rotate-90" />
              <span className="sr-only">Toggle</span>
            </Button>
          </CollapsibleTrigger>
        ) : (
          <div className="w-9" /> // 자식이 없으면 공간만 차지
        )}
        
        <div 
          className="flex-1 cursor-pointer"
          onClick={() => onNodeSelect(node)}
        >
          {isBlock ? '📁' : '📄'} {node.title}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onAction('add', node)}>
              <Plus className="mr-2 h-4 w-4" />
              <span>추가</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAction('edit', node)}>
              <Edit className="mr-2 h-4 w-4" />
              <span>수정</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAction('delete', node)} className="text-red-500">
              <Trash2 className="mr-2 h-4 w-4" />
              <span>삭제</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {hasChildren && (
        <CollapsibleContent>
          <div className="pl-6">
            {node.children.map(child => (
              <TreeNode key={child.key} node={child} onNodeSelect={onNodeSelect} onAction={onAction} />
            ))}
          </div>
        </CollapsibleContent>
      )}
    </Collapsible>
  );
};


export default function DbComponentTree({ onSelectAttribute }) {
  const [treeData, setTreeData] = useState([]);
  const [searchText, setSearchText] = useState('');

  // Modal(Dialog) state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [currentNode, setCurrentNode] = useState(null);
  const [formData, setFormData] = useState({ class_name: '', attribute: '', description: '' });
  
  const { toast } = useToast(); // toast 훅 사용 준비

  const buildTree = (data, parentId = null) => {
    return data
      .filter(item => item.parent_id === parentId)
      .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999))
      .map(item => ({
        title: item.class_name,
        key: item.id,
        type: item.attribute ? 'attribute' : 'block',
        raw: item,
        children: buildTree(data, item.id),
      }));
  };

  const refreshData = async () => {
    const { data, error } = await supabase.from('autodoc').select('*');
    if (error) {
       toast({
        variant: "destructive",
        title: "오류",
        description: "데이터를 불러오는 데 실패했습니다: " + error.message,
      });
    } else {
      setTreeData(buildTree(data));
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleAction = (action, node) => {
    setCurrentNode(node);
    if (action === 'add') {
      setModalMode('add');
      setFormData({ class_name: '', attribute: '', description: '' });
      setIsModalOpen(true);
    } else if (action === 'edit') {
      setModalMode('edit');
      setFormData({
        class_name: node.raw.class_name || '',
        attribute: node.raw.attribute || '',
        description: node.raw.description || '',
      });
      setIsModalOpen(true);
    } else if (action === 'delete') {
      if (window.confirm(`'${node.title}' 항목을 정말 삭제하시겠습니까?`)) {
        deleteNode(node.key);
      }
    }
  };

  const deleteNode = async (id) => {
    const { error } = await supabase.from('autodoc').delete().eq('id', id);
    if (error) {
      toast({
        variant: "destructive",
        title: "삭제 실패",
        description: error.message,
      });
    } else {
      toast({
        title: "성공",
        description: "항목이 삭제되었습니다.",
      });
      refreshData();
    }
  };

  const handleSave = async () => {
    if (!currentNode) return;
    
    const dataToSave = {
      class_name: formData.class_name,
      attribute: formData.attribute || null,
      description: formData.description || null,
    };

    try {
      let error, data; // 변수를 try 블록 상단에서 선언합니다.

      if (modalMode === 'add') {
        // 'add' 모드일 때
        const response = await supabase.from('autodoc').insert([{ ...dataToSave, parent_id: currentNode.key }]);
        error = response.error;
        data = response.data;
      } else {
        // 'edit' 모드일 때
        const response = await supabase
          .from('autodoc')
          .update(dataToSave)
          .eq('id', currentNode.key)
          .select();
          
        error = response.error;
        data = response.data;
        
        // Edit 모드일 때만 콘솔에 자세한 결과 출력
        console.log("Supabase Update Result:", { data, error });
      }

      if (error) {
        throw error;
      }

      toast({
        title: "성공",
        description: "데이터가 저장되었습니다.",
      });
      setIsModalOpen(false);
      refreshData();
      
    } catch (error) {
      console.error("저장 실패 상세 원인:", error);
      toast({
        variant: "destructive",
        title: "저장 실패",
        description: error.message,
      });
    }
  };
  
  const handleNodeSelect = (node) => {
    if (node.type === 'attribute' && onSelectAttribute) {
      onSelectAttribute(node.raw);
    }
  };

  const filterTree = (nodes, query) => {
    if (!query) return nodes;
    return nodes.reduce((acc, node) => {
      if (node.title.toLowerCase().includes(query.toLowerCase())) {
        acc.push({ ...node, children: filterTree(node.children || [], query) });
      } else if (node.children) {
        const filteredChildren = filterTree(node.children, query);
        if (filteredChildren.length > 0) {
          acc.push({ ...node, children: filteredChildren });
        }
      }
      return acc;
    }, []);
  };
  
  const filteredData = filterTree(treeData, searchText);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
          <div className="flex items-center space-x-2">
            <Component className="h-5 w-5 text-slate-500" />
            <h3 className="text-lg font-semibold text-slate-800">
              DB 컴포넌트 트리뷰
            </h3>
          </div>
        </div>
        <div className="p-4 flex-grow overflow-y-auto">
          <Input
            placeholder="검색..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="mb-4"
          />
          <div>
            {filteredData.map(node => (
              <TreeNode key={node.key} node={node} onNodeSelect={handleNodeSelect} onAction={handleAction} />
            ))}
          </div>
        </div>

        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{modalMode === 'add' ? '항목 추가' : '항목 수정'}</DialogTitle>
              <DialogDescription>
                항목의 세부 정보를 입력하거나 수정하세요. 완료 후 저장 버튼을 클릭하세요.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="class_name" className="text-right">클래스명</Label>
                <Input
                  id="class_name"
                  value={formData.class_name}
                  onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="attribute" className="text-right">속성</Label>
                <Input
                  id="attribute"
                  value={formData.attribute}
                  onChange={(e) => setFormData({ ...formData, attribute: e.target.value })}
                  className="col-span-3"
                  placeholder="블록인 경우 비워두세요"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="description" className="text-right">설명</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="col-span-3"
                  placeholder="속성인 경우에만 작성"
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSave}>저장하기</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
    </div>
  );
}