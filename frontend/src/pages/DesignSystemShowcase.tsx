import React, { useState } from 'react';
import { Heading, Text, CodeTag } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Dropdown } from '../components/ui/Dropdown';
import { Modal } from '../components/ui/Modal';
import { Drawer } from '../components/ui/Drawer';
import { Tooltip } from '../components/ui/Tooltip';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { Tabs } from '../components/ui/Tabs';
import { Progress } from '../components/ui/Progress';
import { useToast } from '../components/ui/ToastContext';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { StatusDot } from '../components/ui/StatusDot';
import { Card, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';

import {
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Search,
  Plus,
  Send,
  Sliders,
  Layers,
  ShieldCheck,
  Eye,
  Trash2,
  ChevronRight,
  Info
} from 'lucide-react';

export const DesignSystemShowcase: React.FC = () => {
  const { toast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [progressVal, setProgressVal] = useState(68);

  const sampleDropdownItems = [
    { label: 'View Telemetry Details', icon: <Eye className="w-4 h-4" /> },
    { label: 'Configure Parameters', icon: <Sliders className="w-4 h-4" /> },
    { label: 'Deactivate Resource', icon: <Trash2 className="w-4 h-4" />, variant: 'danger' as const, divider: true },
  ];

  return (
    <div className="space-y-10 pb-16">
      {/* Header */}
      <div className="border-b border-zinc-800/80 pb-5">
        <div className="flex items-center gap-2 mb-1">
          <Badge variant="ai" size="sm">Design Tokens & UI Kit</Badge>
          <CodeTag>v1.0.0 Component System</CodeTag>
        </div>
        <Heading level={1}>Streamage Design System Showcase</Heading>
        <Text variant="secondary" className="mt-1">
          Comprehensive, reusable visual foundation for Streamage.ai. Designed for enterprise AI operations.
        </Text>
      </div>

      {/* 1. Typography & Colors */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="blue">01</Badge>
          <Heading level={3}>Global Typography & Color System</Heading>
        </div>
        <Card className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <Heading level={2}>Display Heading Level 2</Heading>
            <Heading level={3}>Section Heading Level 3</Heading>
            <Heading level={4}>Sub-heading Level 4</Heading>
            <Text variant="primary">Primary Body Text - Clear, high-legibility crisp layout text.</Text>
            <Text variant="secondary">Secondary Muted Text - Ideal for descriptions and secondary metadata.</Text>
            <Text variant="ai">AI System Text - Accentuated with glowing cyan hierarchy.</Text>
            <div className="flex gap-2">
              <CodeTag>TASK-104</CodeTag>
              <CodeTag>SLA-BREACH</CodeTag>
              <CodeTag>EMP-001</CodeTag>
            </div>
          </div>

          <div className="space-y-3">
            <Text variant="muted">Color Swatches & Tokens</Text>
            <div className="grid grid-cols-4 gap-2">
              <div className="p-3 rounded-lg bg-[#09090b] border border-zinc-800 text-[10px] text-zinc-400 font-mono">#09090b</div>
              <div className="p-3 rounded-lg bg-[#121215] border border-zinc-800 text-[10px] text-zinc-400 font-mono">#121215</div>
              <div className="p-3 rounded-lg bg-blue-600 text-[10px] text-white font-mono">#3b82f6</div>
              <div className="p-3 rounded-lg bg-cyan-600 text-[10px] text-white font-mono">#06b6d4</div>
              <div className="p-3 rounded-lg bg-emerald-600 text-[10px] text-white font-mono">#10b981</div>
              <div className="p-3 rounded-lg bg-amber-600 text-[10px] text-white font-mono">#f59e0b</div>
              <div className="p-3 rounded-lg bg-rose-600 text-[10px] text-white font-mono">#f43f5e</div>
              <div className="p-3 rounded-lg bg-purple-600 text-[10px] text-white font-mono">#8b5cf6</div>
            </div>
          </div>
        </Card>
      </section>

      {/* 2. Buttons */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="blue">02</Badge>
          <Heading level={3}>Button Component Library</Heading>
        </div>
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary Action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost Button</Button>
            <Button variant="glass">Glass Panel</Button>
            <Button variant="danger">Danger Action</Button>
            <Button variant="ai" icon={<Sparkles className="w-4 h-4" />}>
              AI Priority Run
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-zinc-800/80 pt-4">
            <Button size="sm">Small Size</Button>
            <Button size="md">Medium Size</Button>
            <Button size="lg">Large Size</Button>
            <Button isLoading>Loading State</Button>
          </div>
        </Card>
      </section>

      {/* 3. Inputs, Selects & Form Elements */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="blue">03</Badge>
          <Heading level={3}>Inputs & Select Controls</Heading>
        </div>
        <Card className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Input label="Task Title Input" placeholder="Enter task title..." startIcon={<Search className="w-4 h-4" />} />
          <Select
            label="Department Select"
            options={[
              { label: 'COE Operations', value: 'coe' },
              { label: 'Software Engineering', value: 'eng' },
              { label: 'Quality Assurance', value: 'qa' },
            ]}
          />
          <Input
            label="With Validation Error"
            placeholder="Invalid field..."
            error="Required operational parameter missing"
          />
        </Card>
      </section>

      {/* 4. Dropdowns, Dialogs, Drawers & Tooltips */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="blue">04</Badge>
          <Heading level={3}>Overlay & Popup Components</Heading>
        </div>
        <Card className="flex flex-wrap items-center gap-4">
          <Dropdown
            trigger={<Button variant="secondary">Open Dropdown Menu</Button>}
            items={sampleDropdownItems}
          />
          <Button onClick={() => setIsModalOpen(true)} variant="glass">
            Launch Dialog Modal
          </Button>
          <Button onClick={() => setIsDrawerOpen(true)} variant="glass">
            Open Contextual Drawer
          </Button>
          <Tooltip content="COE SLA Auto-check Active" position="top">
            <div className="p-2 bg-zinc-900 rounded-lg border border-zinc-800 text-xs text-zinc-300 flex items-center gap-1.5 cursor-pointer">
              <Info className="w-4 h-4 text-blue-400" /> Hover for Tooltip
            </div>
          </Tooltip>
        </Card>
      </section>

      {/* 5. Badges, Avatars & Status Dots */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="blue">05</Badge>
          <Heading level={3}>Badges, Avatars & Indicators</Heading>
        </div>
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="zinc">Zinc Neutral</Badge>
            <Badge variant="blue">Blue Active</Badge>
            <Badge variant="emerald">Emerald SLA</Badge>
            <Badge variant="amber">Amber High</Badge>
            <Badge variant="rose">Critical Priority</Badge>
            <Badge variant="ai">AI Prioritized 98.5</Badge>
          </div>
          <div className="flex items-center gap-6 border-t border-zinc-800/80 pt-4">
            <Avatar name="Alexandra Vance" size="sm" status="online" />
            <Avatar name="Marcus Sterling" size="md" status="busy" />
            <Avatar name="Elena Rostova" size="lg" status="away" />
            <div className="flex items-center gap-4">
              <StatusDot status="operational" label="Operational" />
              <StatusDot status="degraded" label="Degraded" />
              <StatusDot status="offline" label="Offline" />
            </div>
          </div>
        </Card>
      </section>

      {/* 6. Tabs & Progress */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="blue">06</Badge>
          <Heading level={3}>Tabs & Progress Metrics</Heading>
        </div>
        <Card className="space-y-6">
          <Tabs
            tabs={[
              { id: 'overview', label: 'Overview', count: 12 },
              { id: 'tasks', label: 'Master Tasks', count: 45 },
              { id: 'blockers', label: 'Active Blockers', count: 3 },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <Progress value={progressVal} showLabel color="blue" />
            <div className="flex items-center gap-4">
              <Progress value={85} variant="radial" size="md" showLabel color="emerald" />
              <Text variant="secondary">SLA Turnaround Benchmark (Target 85%)</Text>
            </div>
          </div>
        </Card>
      </section>

      {/* 7. Toast Notifications Trigger */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="blue">07</Badge>
          <Heading level={3}>Toast Notification System</Heading>
        </div>
        <Card className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            onClick={() => toast('Task created successfully', { type: 'success', description: 'TASK-109 saved to database' })}
          >
            Success Toast
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => toast('SLA Breach Detected', { type: 'error', description: 'Task TASK-004 passed 48h deadline' })}
          >
            Error Toast
          </Button>
          <Button
            size="sm"
            variant="ai"
            onClick={() => toast('AI Optimization Matrix Applied', { type: 'ai', description: 'SOP throughput improved by 22%' })}
          >
            AI Notification
          </Button>
        </Card>
      </section>

      {/* 8. Skeletons, Empty States & Error States */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="blue">08</Badge>
          <Heading level={3}>Skeletons & Feedback States</Heading>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="space-y-3">
            <Text variant="muted">Skeleton Loaders</Text>
            <Skeleton variant="statCard" />
            <Skeleton variant="card" />
          </Card>

          <EmptyState
            title="No Active Blockers Found"
            description="All operations are running smoothly without unresolved bottlenecks."
            actionLabel="Log New Blocker"
            onAction={() => toast('Log Blocker triggered')}
          />

          <ErrorState
            title="Telemetry Stream Interrupted"
            message="Unable to fetch live SLA metrics from backend service."
            onRetry={() => toast('Re-connecting telemetry stream...')}
          />
        </div>
      </section>

      {/* Modal Dialog */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Sample Dialog Modal"
        description="This modal uses Framer Motion backdrop fade and scale transitions."
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setIsModalOpen(false)}>Confirm Action</Button>
          </>
        }
      >
        <Text variant="secondary">
          Modal content body area. Responsive scrollable content container with clean border accents.
        </Text>
      </Modal>

      {/* Contextual Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Contextual Right Panel"
        subtitle="Operational telemetry sidebar"
      >
        <div className="space-y-4">
          <Text variant="primary">Contextual Panel Content</Text>
          <Progress value={92} showLabel color="cyan" />
          <Card variant="ai">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Sparkles className="w-4 h-4" /> AI Telemetry Active
            </div>
          </Card>
        </div>
      </Drawer>
    </div>
  );
};
