import { useEffect } from 'react'
import DOMPurify from 'dompurify'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle, FontSize, FontFamily } from '@tiptap/extension-text-style'
import { Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Undo2, Redo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LAUDO_TAGS } from '@/utils/laudoTags'

export function LaudoTextEditor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: false }), TextStyle, FontSize, FontFamily, TextAlign.configure({ types: ['heading', 'paragraph'] })],
    content: DOMPurify.sanitize(html),
    onUpdate: ({ editor }) => onChange(DOMPurify.sanitize(editor.getHTML())),
    editorProps: { attributes: { role: 'textbox', 'aria-label': 'Texto do laudo', class: 'min-h-40 p-4 outline-none break-words' } },
  })
  useEffect(() => {
    if (editor && editor.getHTML() !== html) editor.commands.setContent(DOMPurify.sanitize(html), { emitUpdate: false })
  }, [editor, html])
  if (!editor) return null
  const tools = [
    { icon: Bold, label: 'Negrito', active: editor.isActive('bold'), run: () => editor.chain().focus().toggleBold().run() },
    { icon: Italic, label: 'Itálico', active: editor.isActive('italic'), run: () => editor.chain().focus().toggleItalic().run() },
    { icon: Underline, label: 'Sublinhado', active: editor.isActive('underline'), run: () => editor.chain().focus().toggleUnderline().run() },
    ...([['left', AlignLeft, 'Alinhar à esquerda'], ['center', AlignCenter, 'Centralizar'], ['right', AlignRight, 'Alinhar à direita']] as const).map(([align, icon, label]) => ({ icon, label, active: editor.isActive({ textAlign: align }), run: () => editor.chain().focus().setTextAlign(align).run() })),
    { icon: Undo2, label: 'Desfazer', active: false, run: () => editor.chain().focus().undo().run() },
    { icon: Redo2, label: 'Refazer', active: false, run: () => editor.chain().focus().redo().run() },
  ]
  return <div className="overflow-hidden rounded-md border border-border">
    <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted p-2">
      {tools.map(t => <Button type="button" key={t.label} size="icon" variant={t.active ? 'secondary' : 'ghost'} title={t.label} aria-label={t.label} className="h-8 w-8" onMouseDown={e => e.preventDefault()} onClick={t.run}><t.icon className="h-4 w-4" /></Button>)}
      <Select value={editor.getAttributes('textStyle').fontFamily || 'Arial'} onValueChange={v => editor.chain().focus().setFontFamily(v).run()}>
        <SelectTrigger aria-label="Fonte" className="h-8 w-36"><SelectValue /></SelectTrigger>
        <SelectContent>{['Arial', 'Times New Roman', 'Courier New', 'Georgia', 'Verdana'].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={editor.getAttributes('textStyle').fontSize || '10pt'} onValueChange={v => editor.chain().focus().setFontSize(v).run()}>
        <SelectTrigger aria-label="Tamanho da fonte" className="h-8 w-24"><SelectValue /></SelectTrigger>
        <SelectContent>{[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32].map(n => <SelectItem key={n} value={`${n}pt`}>{n} pt</SelectItem>)}</SelectContent>
      </Select>
    </div>
    <EditorContent editor={editor} />
    <div className="border-t border-border p-2">
      <Select value="" onValueChange={tag => editor.chain().focus().insertContent(tag).run()}>
        <SelectTrigger aria-label="Inserir campo do laudo"><SelectValue placeholder="Inserir campo" /></SelectTrigger>
        <SelectContent>{LAUDO_TAGS.map(t => <SelectItem key={t.tag} value={t.tag}>{t.group} · {t.label}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  </div>
}