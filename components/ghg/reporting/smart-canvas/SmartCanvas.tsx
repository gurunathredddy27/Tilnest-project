"use client";

import React, { useCallback, useRef, useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import Underline from "@tiptap/extension-underline";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Highlighter,
  Heading2,
  List,
  ListOrdered,
  CheckSquare,
  ChevronDown,
} from "lucide-react";
import { DynamicVariable, VARIABLE_COLORS } from "@/lib/ghg/reporting";

type SmartCanvasProps = {
  content: string;
  variables: DynamicVariable[];
  onUpdate: (content: string) => void;
  onVariableInsert: (tag: string) => void;
};

export default function SmartCanvas({
  content,
  variables,
  onUpdate,
  onVariableInsert,
}: SmartCanvasProps) {
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const variableMenuRef = useRef<HTMLDivElement>(null);
  const [showVarMenu, setShowVarMenu] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Begin writing your disclosure...",
      }),
      Highlight,
      Underline,
      TextStyle,
      Color,
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content: content || "",
    onUpdate: ({ editor: e }) => {
      onUpdate(e.getHTML());
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || "", { emitUpdate: false });
    }
  }, [content]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        variableMenuRef.current &&
        !variableMenuRef.current.contains(e.target as Node)
      ) {
        setShowVarMenu(false);
      }
    }
    if (showVarMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showVarMenu]);

  const insertVariable = useCallback(
    (v: DynamicVariable) => {
      if (!editor) return;
      const colors = VARIABLE_COLORS[v.source] ?? {
        bg: "bg-gray-50",
        text: "text-gray-700",
        border: "border-gray-200",
      };
      const html =
        `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium ${colors.bg} ${colors.text} border ${colors.border}" data-variable="${v.tag}" contenteditable="false">` +
        `${v.label}: ${v.value}${v.unit ? " " + v.unit : ""}` +
        `</span>&nbsp;`;
      editor
        .chain()
        .focus()
        .insertContent(html)
        .run();
      setShowVarMenu(false);
    },
    [editor]
  );

  if (!editor) return null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 px-3 py-2 border-b border-gray-200 bg-white flex-wrap">
        <ToolbarBtn
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline"
        >
          <UnderlineIcon className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("highlight")}
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          title="Highlight"
        >
          <Highlighter className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("heading", { level: 2 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          title="Heading"
        >
          <Heading2 className="w-4 h-4" />
        </ToolbarBtn>
        <div className="w-px h-5 bg-gray-200 mx-1" />
        <ToolbarBtn
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Ordered List"
        >
          <ListOrdered className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("taskList")}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          title="Task List"
        >
          <CheckSquare className="w-4 h-4" />
        </ToolbarBtn>
        <div className="w-px h-5 bg-gray-200 mx-1" />
        <div className="relative" ref={variableMenuRef}>
          <button
            onClick={() => setShowVarMenu(!showVarMenu)}
            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-600
              rounded hover:bg-gray-100 transition-colors"
          >
            Insert Variable
            <ChevronDown className="w-3 h-3" />
          </button>
          {showVarMenu && (
            <div className="absolute left-0 top-full mt-1 w-72 max-h-60 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg z-30 py-1">
              {variables.length === 0 && (
                <div className="px-3 py-2 text-xs text-gray-400">
                  No variables available
                </div>
              )}
              {variables.map((v) => {
                const colors =
                  VARIABLE_COLORS[v.source] ?? {
                    bg: "bg-gray-50",
                    text: "text-gray-700",
                  };
                return (
                  <button
                    key={v.tag}
                    onClick={() => insertVariable(v)}
                    className="flex items-center justify-between w-full px-3 py-2 text-left hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-medium px-1.5 py-0.5 rounded ${colors.bg} ${colors.text}`}
                      >
                        {v.label}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {v.value}
                      {v.unit ? ` ${v.unit}` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div ref={editorContainerRef} className="flex-1 overflow-y-auto">
        <EditorContent
          editor={editor}
          className="prose prose-sm max-w-none p-6 min-h-[600px] focus:outline-none"
        />
      </div>

      {variables.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 border-t border-gray-200 bg-gray-50 flex-wrap">
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mr-1">
            Linked Variables
          </span>
          {variables.map((v) => {
            const colors =
              VARIABLE_COLORS[v.source] ?? {
                bg: "bg-gray-50",
                text: "text-gray-700",
                border: "border-gray-200",
              };
            return (
              <span
                key={v.tag}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${colors.bg} ${colors.text} ${colors.border}`}
                title={`${v.source} · updated ${new Date(v.lastUpdated).toLocaleDateString()}`}
              >
                {v.label}: {v.value}
                {v.unit ? ` ${v.unit}` : ""}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ToolbarBtn({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded transition-colors ${
        active
          ? "bg-[#009879]/10 text-[#009879]"
          : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
      }`}
    >
      {children}
    </button>
  );
}
