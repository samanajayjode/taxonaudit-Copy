import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { APPROVED_TAXONOMY } from '../data/taxonomy';
import type { EvaluatedJobRecord } from '../types/audit';

interface TaxonomyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  records: EvaluatedJobRecord[];
}

export function TaxonomyDrawer({ isOpen, onClose, records }: TaxonomyDrawerProps) {
  const [query, setQuery] = useState('');

  const skillStats = useMemo(() => {
    const reqCounts = new Map<string, number>();
    const optCounts = new Map<string, number>();
    const predCounts = new Map<string, number>();

    for (const rec of records) {
      for (const s of rec.annotation.required_skills) {
        reqCounts.set(s, (reqCounts.get(s) ?? 0) + 1);
      }
      for (const s of rec.annotation.optional_skills) {
        optCounts.set(s, (optCounts.get(s) ?? 0) + 1);
      }
      for (const s of rec.annotation.normalized_model_tags) {
        predCounts.set(s, (predCounts.get(s) ?? 0) + 1);
      }
    }

    return APPROVED_TAXONOMY.map((skill) => ({
      skill,
      required: reqCounts.get(skill) ?? 0,
      optional: optCounts.get(skill) ?? 0,
      predicted: predCounts.get(skill) ?? 0,
    }));
  }, [records]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return skillStats;
    return skillStats.filter((item) => item.skill.toLowerCase().includes(q));
  }, [skillStats, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/25"
      role="dialog"
      aria-modal="true"
      aria-label="Approved Skill Taxonomy Reference"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-lg bg-[#FFFFFF] border-l border-[#E5E7EB] h-full flex flex-col">
        <header className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Approved Skill Taxonomy
            </h2>
            <p className="text-xs text-[#52525B]">
              54 canonical entries from skill-list.csv
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close taxonomy drawer"
            className="p-1.5 rounded-md text-[#52525B] hover:text-[#111827] hover:bg-[#F8F8F7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="px-6 py-3 border-b border-[#E5E7EB] bg-[#F8F8F7]">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter 54 canonical skills..."
              aria-label="Filter approved skills"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#111827] placeholder:text-[#71717A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 bg-[#FFFFFF] border-b border-[#E5E7EB] text-xs font-medium text-[#52525B]">
              <tr>
                <th className="py-2.5 px-6 text-left">Canonical Skill</th>
                <th className="py-2.5 px-3 text-right font-mono">Req</th>
                <th className="py-2.5 px-3 text-right font-mono">Opt</th>
                <th className="py-2.5 px-6 text-right font-mono">Pred</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((item) => (
                <tr key={item.skill} className="hover:bg-[#F8F8F7]">
                  <td className="py-2 px-6 font-medium text-[#111827]">{item.skill}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#15803D]">
                    {item.required}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#B45309]">
                    {item.optional}
                  </td>
                  <td className="py-2 px-6 text-right font-mono tabular-nums text-[#52525B]">
                    {item.predicted}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </aside>
    </div>
  );
}
