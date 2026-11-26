import React, { useEffect, useState } from 'react';
import { Layers, RefreshCw } from 'lucide-react';
import { dependencyApi } from '../../services/dependencyApi';
import { DependencyGraphResponse } from '../../types';
import { DependencyGraphView } from '../../components/DependencyGraphView';

export const DependenciesPage: React.FC = () => {
  const [data, setData] = useState<DependencyGraphResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadGraph = async () => {
    try {
      setLoading(true);
      const res = await dependencyApi.getGraph();
      setData(res);
    } catch (err) {
      console.error("Failed to load dependency graph:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGraph();
  }, []);

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-zinc-400 font-mono">Computing Dependency DAG & Critical Path...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-24 text-center text-zinc-400">
        Failed to load dependency graph.
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-purple-950/40 via-zinc-900/60 to-zinc-900/60 border border-purple-500/20 shadow-2xl backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-100">Dependency Intelligence Graph</h1>
              <p className="text-xs text-zinc-400 font-mono">Directed Acyclic Graph (DAG), Critical Path & Bottleneck Forecasting</p>
            </div>
          </div>
        </div>

        <button
          onClick={loadGraph}
          className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Refresh DAG"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <DependencyGraphView graph={data} />
    </div>
  );
};
