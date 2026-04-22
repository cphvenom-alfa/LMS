"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, List, ListOrdered, Heading2, Code } from "lucide-react";

interface TiptapEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export default function TiptapEditor({ content, onChange, placeholder = "Write something...", minHeight = "150px" }: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder }),
    ],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  if (!editor) return null;

  const tools = [
    { icon: Bold,        action: () => editor.chain().focus().toggleBold().run(),        active: () => editor.isActive("bold"),         label: "Bold"          },
    { icon: Italic,      action: () => editor.chain().focus().toggleItalic().run(),      active: () => editor.isActive("italic"),       label: "Italic"        },
    { icon: Heading2,    action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: () => editor.isActive("heading", { level: 2 }), label: "Heading" },
    { icon: List,        action: () => editor.chain().focus().toggleBulletList().run(),  active: () => editor.isActive("bulletList"),  label: "Bullet List"   },
    { icon: ListOrdered, action: () => editor.chain().focus().toggleOrderedList().run(), active: () => editor.isActive("orderedList"), label: "Ordered List"  },
    { icon: Code,        action: () => editor.chain().focus().toggleCode().run(),        active: () => editor.isActive("code"),         label: "Code"          },
  ];

  return (
    <div className="bg-white">
      {/* Toolbar */}
      <div className="flex items-center gap-1 border-b border-gray-100 px-3 py-2">
        {tools.map(tool => (
          <button key={tool.label} type="button" onClick={tool.action}
            className={`rounded-lg p-1.5 transition ${tool.active() ? "bg-indigo-100 text-indigo-700" : "text-gray-400 hover:bg-gray-100 hover:text-gray-700"}`}
            title={tool.label}>
            <tool.icon className="w-4 h-4" />
          </button>
        ))}
      </div>
      <EditorContent editor={editor}
        className="prose prose-sm max-w-none px-4 py-3 focus:outline-none"
        style={{ minHeight }} />
    </div>
  );
}
