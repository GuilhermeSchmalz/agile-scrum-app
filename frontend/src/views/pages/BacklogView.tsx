import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { FormEvent } from 'react';
import { useBacklogController } from '../../controllers/useBacklogController';
import type { TaskPriority } from '../../models/types';

const PRIORITY_STYLES: Record<TaskPriority, { label: string; cls: string }> = {
  HIGH: { label: 'Alta', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  MEDIUM: { label: 'Média', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  LOW: { label: 'Baixa', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export function BacklogView() {
  const ctrl = useBacklogController();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await ctrl.createTask();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Épico 3 · US-06</span>
          </span>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Backlog & Tasks
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cadastre, priorize e estime tasks rapidamente. Os pontos são convertidos
            automaticamente em horas usando a Baseline do time.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <span className="text-slate-500">Total no Backlog: </span>
            <strong className="text-slate-900">{ctrl.totalBacklogCount}</strong>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
            <span>Sem estimativa: </span>
            <strong>{ctrl.unestimatedCount}</strong>
          </div>
        </div>
      </header>

      {ctrl.feedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
            ctrl.feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {ctrl.feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{ctrl.feedback.message}</span>
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Nova Task no Backlog
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2 lg:col-span-3">
            <label
              htmlFor="task-title"
              className="block text-xs font-semibold text-slate-700 uppercase"
            >
              Título
            </label>
            <input
              id="task-title"
              type="text"
              required
              minLength={2}
              value={ctrl.title}
              onChange={(e) => ctrl.setTitle(e.target.value)}
              placeholder="Ex.: Implementar filtro de impedimentos na Daily"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="task-priority"
              className="block text-xs font-semibold text-slate-700 uppercase"
            >
              Prioridade
            </label>
            <select
              id="task-priority"
              value={ctrl.priority}
              onChange={(e) => ctrl.setPriority(e.target.value as TaskPriority)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="HIGH">Alta</option>
              <option value="MEDIUM">Média</option>
              <option value="LOW">Baixa</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="task-points"
              className="block text-xs font-semibold text-slate-700 uppercase"
            >
              Esforço (pts)
            </label>
            <input
              id="task-points"
              type="number"
              min={0.5}
              max={999}
              step={0.5}
              list="baseline-points-presets"
              value={ctrl.effortPointsText}
              onChange={(e) => ctrl.setEffortPointsText(e.target.value)}
              placeholder="Opcional"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <datalist id="baseline-points-presets">
              {ctrl.baselinePresets.map((pt) => (
                <option key={pt} value={pt} />
              ))}
            </datalist>
            {ctrl.effortPointsText && Number(ctrl.effortPointsText) > 0 && (
              <p className="mt-0.5 text-[11px] text-indigo-700">
                ≈ {ctrl.getEstimatedHours(Number(ctrl.effortPointsText))}h pela
                baseline
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-assignee"
              className="block text-xs font-semibold text-slate-700 uppercase"
            >
              Responsável
            </label>
            <select
              id="task-assignee"
              value={ctrl.assigneeId}
              onChange={(e) => ctrl.setAssigneeId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Sem responsável</option>
              {ctrl.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.roleTitle})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-5">
            <label
              htmlFor="task-desc"
              className="block text-xs font-semibold text-slate-700 uppercase"
            >
              Descrição (opcional)
            </label>
            <input
              id="task-desc"
              type="text"
              value={ctrl.description}
              onChange={(e) => ctrl.setDescription(e.target.value)}
              placeholder="Critérios rápidos ou contexto técnico"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={ctrl.isCreating}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {ctrl.isCreating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Adicionar</span>
            </button>
          </div>
        </div>
      </form>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={ctrl.search}
              onChange={(e) => ctrl.setSearch(e.target.value)}
              placeholder="Buscar task por título ou descrição..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filtrar por prioridade"
              value={ctrl.priorityFilter}
              onChange={(e) =>
                ctrl.setPriorityFilter(e.target.value as TaskPriority | 'ALL')
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="ALL">Todas as prioridades</option>
              <option value="HIGH">Alta</option>
              <option value="MEDIUM">Média</option>
              <option value="LOW">Baixa</option>
            </select>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={ctrl.onlyUnestimated}
                onChange={(e) => ctrl.setOnlyUnestimated(e.target.checked)}
                className="rounded border-slate-300 accent-indigo-600"
              />
              <span>Apenas sem estimativa</span>
            </label>
          </div>
        </div>

        {ctrl.isLoading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Carregando backlog...</span>
          </div>
        ) : ctrl.tasks.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Nenhuma task encontrada no backlog com os filtros atuais.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {ctrl.tasks.map((task, idx) => {
              const priorityBadge = PRIORITY_STYLES[task.priority];
              const isUnestimated =
                task.effortPoints === null || task.effortPoints <= 0;
              const hours =
                task.estimatedHours ?? ctrl.getEstimatedHours(task.effortPoints);

              return (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${priorityBadge.cls}`}
                      >
                        {priorityBadge.label}
                      </span>
                      {isUnestimated && (
                        <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          Sem estimativa
                        </span>
                      )}
                      <p className="font-medium text-slate-900">{task.title}</p>
                    </div>
                    {task.description && (
                      <p className="mt-1 text-xs text-slate-500">
                        {task.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0.5}
                        max={999}
                        step={0.5}
                        list="baseline-points-presets"
                        aria-label={`Pontos da task ${task.title}`}
                        defaultValue={task.effortPoints ?? ''}
                        key={`${task.id}-${task.effortPoints ?? 'none'}`}
                        onBlur={(e) => {
                          const raw = e.target.value.trim();
                          const next = raw === '' ? null : Number(raw);
                          if (next !== task.effortPoints) {
                            ctrl.updateTask(task.id, {
                              effortPoints:
                                next !== null && Number.isFinite(next) && next > 0
                                  ? next
                                  : null,
                            });
                          }
                        }}
                        placeholder="pts"
                        className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
                      />
                      <span className="w-12 text-[11px] text-slate-500">
                        {hours > 0 ? `${hours}h` : '—'}
                      </span>
                    </div>

                    <select
                      aria-label={`Responsável da task ${task.title}`}
                      value={task.assigneeId ?? ''}
                      onChange={(e) =>
                        ctrl.updateTask(task.id, {
                          assigneeId: e.target.value || null,
                        })
                      }
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                    >
                      <option value="">Sem responsável</option>
                      {ctrl.members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </select>

                    <div className="inline-flex items-center rounded-md border border-slate-200">
                      <button
                        type="button"
                        disabled={idx === 0 || ctrl.isMutating}
                        onClick={() => ctrl.moveTaskOrder(task.id, 'up')}
                        aria-label={`Subir prioridade de ${task.title}`}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={
                          idx === ctrl.tasks.length - 1 || ctrl.isMutating
                        }
                        onClick={() => ctrl.moveTaskOrder(task.id, 'down')}
                        aria-label={`Descer prioridade de ${task.title}`}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={ctrl.isMutating}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Excluir permanentemente a task "${task.title}"?`,
                          )
                        ) {
                          ctrl.deleteTask(task.id);
                        }
                      }}
                      aria-label={`Excluir task ${task.title}`}
                      className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
