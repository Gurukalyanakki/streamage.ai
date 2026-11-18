import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { AllocationSelector } from './AllocationSelector';
import { useCreateTask } from '../../hooks/useTasks';
import { authApi } from '../../services/authApi';
import { taskApi } from '../../services/taskApi';
import { Department, Project } from '../../types';
import { useToast } from '../../components/ui/ToastContext';
import { Sparkles, Calendar, Clock, AlertCircle, FileText, CheckSquare } from 'lucide-react';

interface TaskCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultStatus?: string;
}

export const TaskCreateModal: React.FC<TaskCreateModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultStatus = 'NOT_STARTED',
}) => {
  const { toast } = useToast();
  const createTaskMutation = useCreateTask();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [projectId, setProjectId] = useState<number | undefined>();
  const [assigneeId, setAssigneeId] = useState<number | null>(null);
  const [priority, setPriority] = useState('L2');
  const [status, setStatus] = useState(defaultStatus);
  const [dueDate, setDueDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('8.0');
  const [comments, setComments] = useState('');

  const [departments, setDepartments] = useState<Department[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    authApi.getPublicDepartments().then((data) => {
      setDepartments(data);
      if (data.length > 0) setDepartmentId(data[0].id);
    });
  }, []);

  useEffect(() => {
    if (departmentId) {
      taskApi.getProjects(departmentId).then(setProjects).catch(console.error);
    }
  }, [departmentId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !departmentId) {
      toast('Title and department are required', { type: 'error' });
      return;
    }

    try {
      await createTaskMutation.mutateAsync({
        title,
        description,
        department_id: departmentId,
        project_id: projectId,
        assignee_id: assigneeId || undefined,
        priority,
        status,
        sla_due_date: dueDate ? new Date(dueDate).toISOString() : undefined,
        estimated_hours: parseFloat(estimatedHours) || 8.0,
        comments,
      });

      toast('Task created successfully', {
        type: 'success',
        description: `Task "${title}" created and assigned. Saved to PostgreSQL.`,
      });

      // Reset form
      setTitle('');
      setDescription('');
      setComments('');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Failed to create task', { type: 'error' });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Operational Task"
      subtitle="Intake task details, assign owners, and configure execution SLAs"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Task Title"
          required
          placeholder="e.g. Deploy Kubernetes COE Monitoring Stack"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-zinc-400" /> Operational Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed scope of work, technical requirements, and acceptance criteria..."
            className="w-full bg-[#16161a] border border-zinc-800 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Department"
            options={departments.map((d) => ({ label: `${d.name} (${d.code})`, value: d.id }))}
            value={departmentId || ''}
            onChange={(e) => {
              const id = parseInt(e.target.value);
              setDepartmentId(id);
              setAssigneeId(null);
            }}
          />

          <Select
            label="Project Context"
            options={[
              { label: 'No Specific Project', value: '' },
              ...projects.map((p) => ({ label: `${p.name} [${p.key}]`, value: p.id })),
            ]}
            value={projectId || ''}
            onChange={(e) => setProjectId(e.target.value ? parseInt(e.target.value) : undefined)}
          />
        </div>

        {/* Dynamic Employee Workload Allocation Selector */}
        <AllocationSelector
          departmentId={departmentId}
          selectedAssigneeId={assigneeId}
          onSelectAssignee={setAssigneeId}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="Priority SLA"
            options={[
              { label: 'L1 - Critical SLA', value: 'L1' },
              { label: 'L2 - High Priority', value: 'L2' },
              { label: 'L3 - Medium / Normal', value: 'L3' },
            ]}
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          />

          <Select
            label="Initial Status"
            options={[
              { label: 'NOT STARTED', value: 'NOT_STARTED' },
              { label: 'BACKLOG', value: 'BACKLOG' },
              { label: 'IN PROGRESS', value: 'IN_PROGRESS' },
              { label: 'BLOCKED', value: 'BLOCKED' },
              { label: 'DONE', value: 'DONE' },
            ]}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          />

          <Input
            label="SLA Target Due Date"
            type="date"
            startIcon={<Calendar className="w-4 h-4 text-zinc-400" />}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        <Input
          label="Estimated Hours"
          type="number"
          step="0.5"
          startIcon={<Clock className="w-4 h-4 text-zinc-400" />}
          placeholder="e.g. 8.0"
          value={estimatedHours}
          onChange={(e) => setEstimatedHours(e.target.value)}
        />

        <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={createTaskMutation.isPending}
            icon={<CheckSquare className="w-4 h-4" />}
            size="sm"
          >
            Create Task Profile
          </Button>
        </div>
      </form>
    </Modal>
  );
};
