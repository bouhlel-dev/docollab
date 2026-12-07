import { useState } from 'react';
import { Box, Button, Menu, MenuItem, Typography } from '@mui/material';
import type { Editor } from '@tiptap/react';
import { AppIconButton } from '../../components/AppIconButton';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';

interface EditorToolbarProps {
  editor: Editor | null;
  disabled?: boolean;
}

interface BlockOption {
  id: string;
  labelKey: 'toolbar.normal' | 'toolbar.h1' | 'toolbar.h2' | 'toolbar.h3';
  hint: string;
  isActive: (editor: Editor) => boolean;
  apply: (editor: Editor) => void;
}

const BLOCKS: BlockOption[] = [
  {
    id: 'paragraph',
    labelKey: 'toolbar.normal',
    hint: 'Ctrl+Alt+0',
    isActive: (editor) => editor.isActive('paragraph'),
    apply: (editor) => editor.chain().focus().setParagraph().run(),
  },
  {
    id: 'h1',
    labelKey: 'toolbar.h1',
    hint: 'Ctrl+Alt+1',
    isActive: (editor) => editor.isActive('heading', { level: 1 }),
    apply: (editor) => editor.chain().focus().setHeading({ level: 1 }).run(),
  },
  {
    id: 'h2',
    labelKey: 'toolbar.h2',
    hint: 'Ctrl+Alt+2',
    isActive: (editor) => editor.isActive('heading', { level: 2 }),
    apply: (editor) => editor.chain().focus().setHeading({ level: 2 }).run(),
  },
  {
    id: 'h3',
    labelKey: 'toolbar.h3',
    hint: 'Ctrl+Alt+3',
    isActive: (editor) => editor.isActive('heading', { level: 3 }),
    apply: (editor) => editor.chain().focus().setHeading({ level: 3 }).run(),
  },
];

function Divider() {
  return <span className="editor-toolbar__divider" aria-hidden="true" />;
}

export function EditorToolbar({ editor, disabled = false }: EditorToolbarProps) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const { t } = useI18n();

  if (!editor) {
    return <Box className="editor-toolbar" aria-hidden="true" sx={{ visibility: 'hidden' }} />;
  }

  const inactive = disabled || !editor.isEditable;
  const currentBlock = BLOCKS.find((block) => block.isActive(editor)) ?? BLOCKS[0]!;

  return (
    <Box component="div" className="editor-toolbar" role="toolbar" aria-label={t('editor.formattingAria')}>
      <Button
        className="editor-toolbar__style"
        onClick={(event) => setMenuAnchor(event.currentTarget)}
        disabled={inactive}
        aria-haspopup="menu"
        aria-expanded={menuAnchor ? 'true' : undefined}
        endIcon={<Icon name="expand_more" size={18} />}
        disableRipple
        sx={(theme) => ({
          color: theme.md.color.onSurface,
          backgroundColor: 'transparent',
          '&:hover': { backgroundColor: theme.md.color.surfaceContainerHigh },
        })}
      >
        {currentBlock ? t(currentBlock.labelKey) : ''}
      </Button>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { minWidth: 240 } } }}
      >
        {BLOCKS.map((block) => (
          <MenuItem
            key={block.id}
            selected={block.isActive(editor)}
            onClick={() => {
              block.apply(editor);
              setMenuAnchor(null);
            }}
            sx={{ justifyContent: 'space-between', gap: 3 }}
          >
            <Typography component="span" sx={{ fontSize: 14 }}>
              {t(block.labelKey)}
            </Typography>
            <Typography
              component="span"
              sx={(theme) => ({ fontSize: 11, color: theme.md.color.onSurfaceVariant })}
            >
              {block.hint}
            </Typography>
          </MenuItem>
        ))}
      </Menu>

      <Divider />

      <Box className="editor-toolbar__group">
        <AppIconButton
          icon="undo"
          label={t('toolbar.undo')}
          className="editor-toolbar__button"
          disabled={inactive || !editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        />
        <AppIconButton
          icon="redo"
          label={t('toolbar.redo')}
          className="editor-toolbar__button"
          disabled={inactive || !editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        />
      </Box>

      <Divider />

      <Box className="editor-toolbar__group">
        <AppIconButton
          icon="format_bold"
          label={t('toolbar.bold')}
          className="editor-toolbar__button"
          active={editor.isActive('bold')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <AppIconButton
          icon="format_italic"
          label={t('toolbar.italic')}
          className="editor-toolbar__button"
          active={editor.isActive('italic')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <AppIconButton
          icon="format_underlined"
          label={t('toolbar.underline')}
          className="editor-toolbar__button"
          active={editor.isActive('underline')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        />
        <AppIconButton
          icon="strikethrough_s"
          label={t('toolbar.strike')}
          className="editor-toolbar__button"
          active={editor.isActive('strike')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        />
        <AppIconButton
          icon="code"
          label={t('toolbar.code')}
          className="editor-toolbar__button"
          active={editor.isActive('code')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleCode().run()}
        />
      </Box>

      <Divider />

      <Box className="editor-toolbar__group">
        <AppIconButton
          icon="format_list_bulleted"
          label={t('toolbar.bulletList')}
          className="editor-toolbar__button"
          active={editor.isActive('bulletList')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <AppIconButton
          icon="format_list_numbered"
          label={t('toolbar.numberedList')}
          className="editor-toolbar__button"
          active={editor.isActive('orderedList')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <AppIconButton
          icon="format_quote"
          label={t('toolbar.quote')}
          className="editor-toolbar__button"
          active={editor.isActive('blockquote')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />
        <AppIconButton
          icon="code_blocks"
          label={t('toolbar.codeBlock')}
          className="editor-toolbar__button"
          active={editor.isActive('codeBlock')}
          disabled={inactive}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        />
        <AppIconButton
          icon="horizontal_rule"
          label={t('toolbar.divider')}
          className="editor-toolbar__button"
          disabled={inactive}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        />
      </Box>

      <Divider />

      <Box className="editor-toolbar__group">
        <AppIconButton
          icon="format_clear"
          label={t('toolbar.clear')}
          className="editor-toolbar__button"
          disabled={inactive}
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        />
      </Box>
    </Box>
  );
}
