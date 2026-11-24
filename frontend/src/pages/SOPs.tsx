import React, { useState, useEffect } from 'react';
import { sopApi, userApi } from '../services/authApi';
import { SOP, Department } from '../types';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { FileText, Sparkles, Plus, CheckCircle, ShieldCheck } from 'lucide-react';

export const SOPs: React.FC = () => {
  const [sops, setSops] = useState<SOP[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedSop, setSelectedSop] = useState<SOP | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Operations');
  const [content, setContent] = useState('');
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [isLoading, setIsLoading] = useState(false);

  const loadSOPs = async () => {
    try {
      const data = await sopApi.getSOPs();
      setSops(data);
      if (data.length > 0 && !selectedSop) {
        setSelectedSop(data[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSOPs();
    userApi.getDepartments().then((depts) => {
      setDepartments(depts);
      if (depts.length > 0) setDepartmentId(depts[0].id);
    }).catch(console.error);
  }, []);

  const handleCreateSOP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!departmentId) return;
    setIsLoading(true);
    try {
      await sopApi.createSOP({
        title,
        category,
        content,
        department_id: departmentId,
        version: '1.0'
      });
      setIsModalOpen(false);
      setTitle('');
      setContent('');
      loadSOPs();
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptimizeSOP = async () => {
    if (!selectedSop) return;
    setIsOptimizing(true);
    try {
      const updated = await sopApi.optimizeSOP(selectedSop.id);
      setSelectedSop(updated);
      loadSOPs();
    } catch (err) {
      console.error(err);
    } finally {
      setIsOptimizing(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-purple-400" /> AI-Assisted SOP Optimization Workbench
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Digitally manage Standard Operating Procedures and execute AI bottleneck analysis
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} icon={<Plus className="w-4 h-4" />}>
          New SOP Document
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side SOP List */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider px-1">
            Department SOP Documents
          </h3>
          {sops.map((sop) => (
            <div
              key={sop.id}
              onClick={() => setSelectedSop(sop)}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                selectedSop?.id === sop.id
                  ? 'bg-blue-950/20 border-blue-500/50 shadow-lg'
                  : 'bg-[#121215] border-zinc-800/80 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Badge variant="purple" size="sm">v{sop.version}</Badge>
                <span className="text-[10px] text-zinc-400 font-medium">{sop.category}</span>
              </div>
              <h4 className="font-semibold text-zinc-100 text-sm">{sop.title}</h4>
              <p className="text-xs text-zinc-400 mt-1">Dept: {sop.department?.name}</p>
            </div>
          ))}
        </div>

        {/* Right Side Detail & AI Optimization View */}
        <div className="lg:col-span-2 space-y-6">
          {selectedSop ? (
            <Card>
              <CardHeader>
                <div>
                  <h2 className="text-lg font-bold text-white">{selectedSop.title}</h2>
                  <p className="text-xs text-zinc-400">Department: {selectedSop.department?.name} • Category: {selectedSop.category}</p>
                </div>
                <Button
                  size="sm"
                  onClick={handleOptimizeSOP}
                  isLoading={isOptimizing}
                  icon={<Sparkles className="w-4 h-4 text-blue-400" />}
                >
                  Optimize with AI
                </Button>
              </CardHeader>

              {/* Standard Content */}
              <div className="space-y-4 text-xs">
                <div>
                  <h4 className="font-semibold text-zinc-300 mb-2">Standard Operating Procedure Content</h4>
                  <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-300 whitespace-pre-wrap leading-relaxed">
                    {selectedSop.content}
                  </div>
                </div>

                {/* AI Optimization Output */}
                {selectedSop.ai_optimizations && (
                  <div className="p-5 bg-gradient-to-r from-blue-950/30 via-purple-950/20 to-zinc-900 border border-blue-800/40 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-blue-300 flex items-center gap-1.5 text-sm">
                        <Sparkles className="w-4 h-4 text-blue-400" /> AI Execution Optimization Analysis
                      </h4>
                      {selectedSop.last_optimized_at && (
                        <span className="text-[10px] text-zinc-400">
                          Last calculated: {new Date(selectedSop.last_optimized_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <div className="text-zinc-200 whitespace-pre-wrap leading-relaxed font-sans">
                      {selectedSop.ai_optimizations}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ) : (
            <Card className="p-8 text-center text-xs text-zinc-500 italic">Select an SOP document to view and optimize.</Card>
          )}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create SOP Document">
        <form onSubmit={handleCreateSOP} className="space-y-4 text-xs">
          <Input label="SOP Title *" required placeholder="e.g. Incident Escalation & Blocker Playbook" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-zinc-300 mb-1">Category</label>
              <input value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-zinc-900 border border-zinc-700 rounded px-2.5 py-2 text-xs text-zinc-100" />
            </div>
            <div>
              <label className="block font-medium text-zinc-300 mb-1">Department *</label>
              <select value={departmentId || ''} onChange={(e) => setDepartmentId(parseInt(e.target.value))} className="w-full bg-zinc-900 border border-zinc-700 rounded px-2.5 py-2 text-xs text-zinc-100">
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-medium text-zinc-300 mb-1">Procedure Steps & Guidelines *</label>
            <textarea rows={6} required value={content} onChange={(e) => setContent(e.target.value)} className="w-full bg-zinc-900 border border-zinc-700 rounded p-3 text-xs text-zinc-100" />
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-zinc-800">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isLoading}>Save SOP</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
