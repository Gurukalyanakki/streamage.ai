import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  Link as LinkIcon,
  CheckCircle2,
  MoreVertical,
  Layers,
  Sparkles,
  ArrowRight,
  FolderKanban
} from 'lucide-react';
import { checklistApi, ChecklistItem } from '../../services/checklistApi';
import { Task, Project } from '../../types';
import { taskApi } from '../../services/taskApi';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/ToastContext';

interface ChecklistWidgetProps {
  projectId?: number;
  title?: string;
  onTaskClick?: (taskId: number) => void;
  compact?: boolean;
}

export const ChecklistWidget: React.FC<ChecklistWidgetProps> = ({
  projectId,
  title,
  onTaskClick,
  compact = false
}) => {
  const { toast } = useToast();
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Editing state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  // Link Task dialog
  const [linkingItemId, setLinkingItemId] = useState<number | null>(null);
  const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
  const [selectedTaskIdToLink, setSelectedTaskIdToLink] = useState<string>('');

  // Convert to Task dialog
  const [convertingItemId, setConvertingItemId] = useState<number | null>(null);
  const [convertProjects, setConvertProjects] = useState<Project[]>([]);
  const [convertProjectId, setConvertProjectId] = useState<string>(projectId ? String(projectId) : '');
  const [convertPriority, setConvertPriority] = useState<string>('Medium');

  const loadChecklist = async () => {
    try {
      setLoading(true);
      const data = projectId
        ? await checklistApi.getProjectChecklist(projectId)
        : await checklistApi.getPersonalChecklist();
      setItems(data || []);
    } catch (err) {
      console.error('Failed to load checklist:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChecklist();
  }, [projectId]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const newItem = projectId
        ? await checklistApi.createProjectItem(projectId, { title: inputValue.trim() })
        : await checklistApi.createPersonalItem({ title: inputValue.trim() });

      setItems((prev) => [newItem, ...prev]);
      setInputValue('');
    } catch (err) {
      toast('Failed to add checklist item.', { type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (item: ChecklistItem) => {
    // Optimistic UI update
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, completed: !i.completed } : i))
    );

    try {
      await checklistApi.toggleItem(item.id);
    } catch (err) {
      // Rollback
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, completed: item.completed } : i))
      );
      toast('Failed to toggle item.', { type: 'error' });
    }
  };

  const handleDelete = async (itemId: number) => {
    const backup = [...items];
    setItems((prev) => prev.filter((i) => i.id !== itemId));

    try {
      await checklistApi.deleteItem(itemId);
    } catch (err) {
      setItems(backup);
      toast('Failed to delete item.', { type: 'error' });
    }
  };

  const handleStartEdit = (item: ChecklistItem) => {
    setEditingId(item.id);
    setEditingText(item.title);
  };

  const handleSaveEdit = async (itemId: number) => {
    if (!editingText.trim()) return;
    try {
      const updated = await checklistApi.updateItem(itemId, { title: editingText.trim() });
      setItems((prev) => prev.map((i) => (i.id === itemId ? updated : i)));
      setEditingId(null);
    } catch (err) {
      toast('Failed to save edit.', { type: 'error' });
    }
  };

  const openLinkTaskDialog = async (itemId: number) => {
    setLinkingItemId(itemId);
    try {
      const tasks = await taskApi.getTasks();
      setAvailableTasks(tasks);
    } catch (err) {
      console.error('Failed to load tasks for linking:', err);
    }
  };

  const handleConfirmLinkTask = async () => {
    if (!linkingItemId || !selectedTaskIdToLink) return;
    try {
      const updated = await checklistApi.linkTask(linkingItemId, parseInt(selectedTaskIdToLink, 10));
      setItems((prev) => prev.map((i) => (i.id === linkingItemId ? updated : i)));
      setLinkingItemId(null);
      setSelectedTaskIdToLink('');
      toast('Checklist item linked to task.', { type: 'success' });
    } catch (err) {
      toast('Failed to link task.', { type: 'error' });
    }
  };

  const openConvertDialog = async (itemId: number) => {
    setConvertingItemId(itemId);
    try {
      const projs = await taskApi.getProjects();
      setConvertProjects(projs);
      if (projectId) {
        setConvertProjectId(String(projectId));
      } else if (projs.length > 0) {
        setConvertProjectId(String(projs[0].id));
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  const handleConfirmConvertToTask = async () => {
    if (!convertingItemId) return;
    try {
      const updated = await checklistApi.convertToTask(convertingItemId, {
        project_id: convertProjectId ? parseInt(convertProjectId, 10) : undefined,
        priority: convertPriority
      });
      setItems((prev) => prev.map((i) => (i.id === convertingItemId ? updated : i)));
      setConvertingItemId(null);
      toast('Converted checklist item to a live task.', { type: 'success' });
    } catch (err) {
      toast('Failed to convert checklist item to task.', { type: 'error' });
    }
  };

  const completedItems = items.filter((i) => i.completed);
  const pendingItems = items.filter((i) => !i.completed);
  const completionPct = items.length > 0 ? Math.round((completedItems.length / items.length) * 100) : 0;

  return (
    <div className={`p-5 rounded-3xl saas-card space-y-4 ${compact ? 'text-xs' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-purple-400" />
          <h3 className="font-bold text-white text-sm">
            {title || (projectId ? 'Project Checklist' : 'My Checklist')}
          </h3>
          <span className="text-[11px] font-mono text-zinc-400 px-2 py-0.5 rounded-full bg-white/[0.05]">
            {completedItems.length}/{items.length}
          </span>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="w-20 bg-zinc-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-purple-300 font-bold">{completionPct}%</span>
          </div>
        )}
      </div>

      {/* Quick Add Input */}
      <form onSubmit={handleQuickAdd} className="relative">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Type a todo and press Enter..."
          className="w-full pl-3 pr-10 py-2 rounded-2xl bg-[#121020]/80 border border-white/[0.12] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 transition-colors"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || isSubmitting}
          className="absolute right-1.5 top-1.5 p-1 rounded-xl bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-30 disabled:hover:bg-purple-600 transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* Checklist Items Stream */}
      {loading ? (
        <div className="py-8 text-center text-xs text-zinc-500 font-mono">Loading checklist...</div>
      ) : items.length === 0 ? (
        <div className="py-6 text-center text-xs text-zinc-500 font-mono">
          No checklist items yet. Add items above to track quick todos.
        </div>
      ) : (
        <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
          {/* Pending items */}
          {pendingItems.length > 0 && (
            <div className="space-y-1.5">
              {pendingItems.map((item) => (
                <ChecklistRow
                  key={item.id}
                  item={item}
                  isEditing={editingId === item.id}
                  editingText={editingText}
                  setEditingText={setEditingText}
                  onToggle={() => handleToggle(item)}
                  onSaveEdit={() => handleSaveEdit(item.id)}
                  onStartEdit={() => handleStartEdit(item)}
                  onDelete={() => handleDelete(item.id)}
                  onOpenLinkTask={() => openLinkTaskDialog(item.id)}
                  onOpenConvert={() => openConvertDialog(item.id)}
                  onTaskClick={onTaskClick}
                />
              ))}
            </div>
          )}

          {/* Completed items */}
          {completedItems.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-white/[0.04]">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold px-1">
                Completed ({completedItems.length})
              </span>
              {completedItems.map((item) => (
                <ChecklistRow
                  key={item.id}
                  item={item}
                  isEditing={editingId === item.id}
                  editingText={editingText}
                  setEditingText={setEditingText}
                  onToggle={() => handleToggle(item)}
                  onSaveEdit={() => handleSaveEdit(item.id)}
                  onStartEdit={() => handleStartEdit(item)}
                  onDelete={() => handleDelete(item.id)}
                  onOpenLinkTask={() => openLinkTaskDialog(item.id)}
                  onOpenConvert={() => openConvertDialog(item.id)}
                  onTaskClick={onTaskClick}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Link Existing Task Modal */}
      {linkingItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl saas-card-glow space-y-4 text-left">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <LinkIcon className="w-4 h-4 text-purple-400" />
              <span>Link Existing Task</span>
            </h4>
            <p className="text-xs text-zinc-400">
              Select a task to link. The checklist item will automatically track this task's status.
            </p>
            <select
              value={selectedTaskIdToLink}
              onChange={(e) => setSelectedTaskIdToLink(e.target.value)}
              className="w-full p-2.5 rounded-2xl bg-[#121020] border border-white/[0.12] text-xs text-white focus:outline-none focus:border-purple-500"
            >
              <option value="">Select a task...</option>
              {availableTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.task_code} — {t.title} ({t.status})
                </option>
              ))}
            </select>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button size="sm" variant="ghost" onClick={() => setLinkingItemId(null)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" disabled={!selectedTaskIdToLink} onClick={handleConfirmLinkTask}>
                Link Task
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Convert to Task Modal */}
      {convertingItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl saas-card-glow space-y-4 text-left">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Convert Checklist to Live Task</span>
            </h4>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-mono text-zinc-400">Target Project</label>
                <select
                  value={convertProjectId}
                  onChange={(e) => setConvertProjectId(e.target.value)}
                  className="w-full p-2.5 mt-1 rounded-2xl bg-[#121020] border border-white/[0.12] text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">No Project (General)</option>
                  {convertProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.key})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-mono text-zinc-400">Priority</label>
                <select
                  value={convertPriority}
                  onChange={(e) => setConvertPriority(e.target.value)}
                  className="w-full p-2.5 mt-1 rounded-2xl bg-[#121020] border border-white/[0.12] text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="Critical">Critical (L1)</option>
                  <option value="High">High (L2)</option>
                  <option value="Medium">Medium (L3)</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button size="sm" variant="ghost" onClick={() => setConvertingItemId(null)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" onClick={handleConfirmConvertToTask}>
                Create & Link Task
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ChecklistRowProps {
  item: ChecklistItem;
  isEditing: boolean;
  editingText: string;
  setEditingText: (s: string) => void;
  onToggle: () => void;
  onSaveEdit: () => void;
  onStartEdit: () => void;
  onDelete: () => void;
  onOpenLinkTask: () => void;
  onOpenConvert: () => void;
  onTaskClick?: (taskId: number) => void;
}

const ChecklistRow: React.FC<ChecklistRowProps> = ({
  item,
  isEditing,
  editingText,
  setEditingText,
  onToggle,
  onSaveEdit,
  onStartEdit,
  onDelete,
  onOpenLinkTask,
  onOpenConvert,
  onTaskClick
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="group relative flex items-start justify-between gap-3 p-2.5 rounded-2xl bg-[#121020]/50 border border-white/[0.04] hover:border-purple-500/25 transition-all">
      {/* Checkbox and Title */}
      <div className="flex items-start gap-2.5 flex-1 min-w-0">
        <button
          onClick={onToggle}
          className="mt-0.5 text-zinc-400 hover:text-purple-400 transition-colors cursor-pointer shrink-0"
        >
          {item.completed ? (
            <CheckSquare className="w-4 h-4 text-emerald-400" />
          ) : (
            <Square className="w-4 h-4 text-zinc-500" />
          )}
        </button>

        <div className="flex-1 min-w-0 space-y-1">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editingText}
                onChange={(e) => setEditingText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onSaveEdit()}
                className="flex-1 p-1 rounded-lg bg-zinc-900 border border-purple-500/40 text-xs text-white focus:outline-none"
                autoFocus
              />
              <button
                onClick={onSaveEdit}
                className="px-2 py-0.5 rounded-lg bg-purple-600 text-[10px] font-bold text-white cursor-pointer"
              >
                Save
              </button>
            </div>
          ) : (
            <p
              className={`text-xs leading-snug break-words transition-all ${
                item.completed ? 'line-through text-zinc-500' : 'text-zinc-200'
              }`}
            >
              {item.title}
            </p>
          )}

          {/* Linked Task Badge */}
          {item.task && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onTaskClick?.(item.task!.id)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-950/40 border border-purple-800/40 text-[10px] font-mono text-purple-300 hover:text-white hover:border-purple-500 transition-all cursor-pointer"
              >
                <span>{item.task.task_code}</span>
                {item.task.project && (
                  <>
                    <span>·</span>
                    <span className="text-zinc-400 truncate max-w-[120px]">{item.task.project.name}</span>
                  </>
                )}
                <ExternalLink className="w-2.5 h-2.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Contextual Actions Menu */}
      <div className="relative shrink-0">
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="p-1 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>

        {menuOpen && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
            <div className="absolute right-0 top-6 z-30 w-44 p-1.5 rounded-2xl saas-card-glow border border-white/[0.12] space-y-0.5 text-xs text-left shadow-2xl animate-fade-in">
              {!item.task_id && (
                <>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenConvert();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    <span>Convert to Task</span>
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenLinkTask();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <LinkIcon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Link Task</span>
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onStartEdit();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-zinc-400" />
                <span>Edit Title</span>
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
