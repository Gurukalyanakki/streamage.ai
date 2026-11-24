import React, { useState, useEffect } from 'react';
import { userApi } from '../services/authApi';
import { Department, User } from '../types';
import { useAuth } from '../features/auth/AuthContext';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Building2, Plus, Users, ShieldAlert } from 'lucide-react';

export const DepartmentManagement: React.FC = () => {
  const { user } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [headId, setHeadId] = useState<number | undefined>();
  const [isLoading, setIsLoading] = useState(false);

  const loadDepts = async () => {
    try {
      const [dData, uData] = await Promise.all([
        userApi.getDepartments(),
        userApi.getUsers()
      ]);
      setDepartments(dData);
      setUsers(uData);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadDepts();
  }, []);

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await userApi.createDepartment({
        name,
        code: code.toUpperCase(),
        description,
        head_id: headId
      });
      setIsModalOpen(false);
      setName('');
      setCode('');
      setDescription('');
      loadDepts();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to create department");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-400" /> Department Management
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Organize COE departments, codes, and department head assignments
          </p>
        </div>
        {user?.role === 'Admin / COE' && (
          <Button onClick={() => setIsModalOpen(true)} icon={<Plus className="w-4 h-4" />}>
            New Department
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {departments.map((d) => {
          const deptHead = users.find((u) => u.id === d.head_id);
          return (
            <Card key={d.id} className="hover:border-zinc-700 transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-bold text-purple-400 bg-purple-950 border border-purple-800/60 px-2 py-0.5 rounded">
                  {d.code}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">{d.name}</h3>
              {d.description && <p className="text-xs text-zinc-400 mt-1">{d.description}</p>}

              <div className="mt-4 pt-3 border-t border-zinc-800/60 text-xs text-zinc-300">
                <span className="font-semibold text-zinc-400">Department Head:</span>{' '}
                {deptHead ? (
                  <span className="text-blue-400 font-semibold">{deptHead.full_name}</span>
                ) : (
                  <span className="text-zinc-500 italic">Unassigned</span>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Department" maxWidth="md">
        <form onSubmit={handleCreateDept} className="space-y-4 text-xs">
          <Input label="Department Name *" required placeholder="e.g. Software Engineering" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Department Code *" required placeholder="e.g. ENG" value={code} onChange={(e) => setCode(e.target.value)} />
          <div>
            <label className="block font-medium text-zinc-300 mb-1">Description</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full bg-zinc-900 border border-zinc-700 rounded p-2.5 text-xs text-zinc-100" />
          </div>
          <div>
            <label className="block font-medium text-zinc-300 mb-1">Assign Department Head</label>
            <select value={headId || ''} onChange={(e) => setHeadId(e.target.value ? parseInt(e.target.value) : undefined)} className="w-full bg-zinc-900 border border-zinc-700 rounded px-2.5 py-2 text-xs text-zinc-100">
              <option value="">None (Unassigned)</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)}
            </select>
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-zinc-800">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isLoading}>Save Department</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
