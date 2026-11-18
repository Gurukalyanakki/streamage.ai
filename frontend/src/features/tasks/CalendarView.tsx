import React, { useState } from 'react';
import { Task } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';

interface CalendarViewProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ tasks, onTaskClick }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const days: Date[] = [];
  let day = startDate;
  while (day <= endDate) {
    days.push(day);
    day = addDays(day, 1);
  }

  const getPriorityBg = (priority: string) => {
    switch (priority) {
      case 'L1':
      case 'Critical': return 'bg-rose-950/80 border-rose-800/80 text-rose-200 hover:bg-rose-900/90';
      case 'L2':
      case 'High': return 'bg-amber-950/80 border-amber-800/80 text-amber-200 hover:bg-amber-900/90';
      case 'L3':
      case 'Medium': return 'bg-blue-950/80 border-blue-800/80 text-blue-200 hover:bg-blue-900/90';
      default: return 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800';
    }
  };

  return (
    <div className="bg-[#121215] border border-zinc-800/90 rounded-2xl p-4 space-y-4 shadow-xl">
      {/* Calendar Header Navigation */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-blue-400" />
          <h2 className="text-lg font-bold text-white tracking-tight">
            {format(currentMonth, 'MMMM yyyy')}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurrentMonth(new Date())}
            className="px-3 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekday Header Row */}
      <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-zinc-400 border-b border-zinc-800/60 pb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((d, idx) => {
          const isCurrentMonth = isSameMonth(d, currentMonth);
          const isToday = isSameDay(d, new Date());

          // Filter tasks due on this date
          const dateTasks = tasks.filter((t) => {
            if (!t.sla_due_date) return false;
            const dueDate = new Date(t.sla_due_date);
            return isSameDay(d, dueDate);
          });

          return (
            <div
              key={idx}
              className={`min-h-[110px] p-1.5 rounded-xl border flex flex-col justify-between transition-all duration-150 ${
                isCurrentMonth ? 'bg-[#151519] border-zinc-800/60' : 'bg-zinc-950/40 border-zinc-900/60 opacity-40'
              } ${isToday ? 'ring-1 ring-blue-500 border-blue-500/80 bg-blue-950/20' : ''}`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className={isToday ? 'text-blue-400 font-mono' : 'text-zinc-400 font-mono'}>
                  {format(d, 'd')}
                </span>
                {dateTasks.length > 0 && (
                  <span className="text-[9px] font-mono font-bold text-zinc-400 bg-zinc-900 px-1.5 py-0.2 rounded">
                    {dateTasks.length}
                  </span>
                )}
              </div>

              {/* Task Items Stack */}
              <div className="space-y-1 my-1 overflow-y-auto max-h-[85px] pr-0.5">
                {dateTasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => onTaskClick(task)}
                    className={`p-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer truncate transition-all duration-150 ${getPriorityBg(
                      task.priority
                    )}`}
                    title={`${task.task_code}: ${task.title}`}
                  >
                    <div className="truncate font-bold flex items-center justify-between gap-1">
                      <span className="truncate">{task.title}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
