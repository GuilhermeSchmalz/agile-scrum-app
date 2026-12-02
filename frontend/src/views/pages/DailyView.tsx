import {
  AlertCircle,
  AlertOctagon,
  CheckCircle2,
  Clock,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useDailyController } from '../../controllers/useDailyController';
import { formatCountdownSeconds } from '../../models/ceremonyModel';
import type { ScrumTask, TaskStatus } from '../../models/types';

const STATUS_COLUMNS: Array<{
  status: TaskStatus;
  label: string;
  badge: string;
}> = [
  { status: 'TODO', label: 'A fazer', badge: 'bg-slate-100 text-slate-700' },
  {
    status: 'IN_PROGRESS',
    label: 'Em andamento',
    badge: 'bg-sky-100 text-sky-800',
  },
  {
    status: 'DONE',
    label: 'Concluído',
    badge: 'bg-emerald-100 text-emerald-800',
  },
];

function DailyTaskCard({
  task,
  isEditable,
  onChangeStatus,
}: {
  task: ScrumTask;
  isEditable: boolean;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
}) {
  return (
    <li className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-slate-900">{task.title}</p>
        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
          {task.effortPoints ?? 0} pts
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500">
          {task.assignee ? task.assignee.name : 'Sem responsável'}
        </span>

        {isEditable ? (
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
            {STATUS_COLUMNS.map((col) => (
              <button
                key={col.status}
                type="button"
                onClick={() => onChangeStatus(task.id, col.status)}
                className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                  task.status === col.status
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {col.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {STATUS_COLUMNS.find((c) => c.status === task.status)?.label}
          </span>
        )}
      </div>
    </li>
  );
}

export function DailyView() {
  const ctrl = useDailyController();

  async function onSubmitImpediment(event: FormEvent) {
    event.preventDefault();
    await ctrl.createImpediment();
  }

  if (ctrl.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Carregando Daily Scrum...</span>
      </div>
    );
  }

  if (ctrl.sprints.length === 0 || !ctrl.board) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">
          Nenhuma Sprint disponível para a Daily
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Crie e inicie uma sprint na Sprint Planning para acompanhar o progresso
          diário e impedimentos.
        </p>
        <Link
          to="/planning"
          className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Ir para Sprint Planning
        </Link>
      </div>
    );
  }

  const { board } = ctrl;
  const openImpediments = board.impediments.filter((i) => i.status === 'OPEN');
  const resolvedImpediments = board.impediments.filter(
    (i) => i.status === 'RESOLVED',
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Selecionar sprint na Daily"
              value={ctrl.selectedSprintId ?? ''}
              onChange={(e) => ctrl.setSelectedSprintId(e.target.value || null)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900"
            >
              {ctrl.sprints.map((sprint) => (
                <option key={sprint.id} value={sprint.id}>
                  {sprint.name} ({sprint.status})
                </option>
              ))}
            </select>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {board.daysRemaining} dia(s) restante(s)
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Daily Scrum</h1>
          {board.sprint.goal && (
            <p className="text-sm text-slate-600">
              <strong>Sprint Goal:</strong> {board.sprint.goal}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-xs">
            <Clock
              className={`h-4 w-4 ${
                ctrl.timerSeconds === 0 ? 'text-rose-600' : 'text-indigo-600'
              }`}
            />
            <span
              className={`font-mono text-lg font-bold ${
                ctrl.timerSeconds <= 60 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {formatCountdownSeconds(ctrl.timerSeconds)}
            </span>
            <button
              type="button"
              onClick={ctrl.toggleTimer}
              aria-label={ctrl.isTimerRunning ? 'Pausar timer' : 'Iniciar timer'}
              className="rounded-md bg-indigo-600 p-1.5 text-white hover:bg-indigo-700"
            >
              {ctrl.isTimerRunning ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={ctrl.resetTimer}
              aria-label="Resetar timer de 15 minutos"
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div
            className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold shadow-xs"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={ctrl.groupBy === 'status'}
              onClick={() => ctrl.setGroupBy('status')}
              className={`rounded-md px-3 py-1.5 ${
                ctrl.groupBy === 'status'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Por Status
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={ctrl.groupBy === 'member'}
              onClick={() => ctrl.setGroupBy('member')}
              className={`rounded-md px-3 py-1.5 ${
                ctrl.groupBy === 'member'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Por Membro
            </button>
          </div>
        </div>
      </header>

      {ctrl.feedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${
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

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-slate-900">
            Progresso da Sprint: {board.progress.deliveredPoints} /{' '}
            {board.progress.totalPoints} pts entregues
          </span>
          <span className="font-bold text-emerald-700">
            {board.progress.completionPercent}%
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-200"
            style={{
              width: `${Math.min(100, board.progress.completionPercent)}%`,
            }}
          />
        </div>
      </section>

      {ctrl.groupBy === 'status' ? (
        <section className="grid gap-4 lg:grid-cols-3">
          {STATUS_COLUMNS.map((col) => {
            const colTasks = board.tasks.filter((t) => t.status === col.status);
            const colPts = colTasks.reduce(
              (sum, t) => sum + (t.effortPoints ?? 0),
              0,
            );
            return (
              <div
                key={col.status}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${col.badge}`}
                  >
                    {col.label} ({colTasks.length})
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {colPts} pts
                  </span>
                </div>
                {colTasks.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    Nenhuma task nesta coluna.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {colTasks.map((task) => (
                      <DailyTaskCard
                        key={task.id}
                        task={task}
                        isEditable={board.isEditable}
                        onChangeStatus={ctrl.updateTaskStatus}
                      />
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {ctrl.memberGroups.length === 0 ? (
            <p className="col-span-full py-8 text-center text-sm text-slate-500">
              Nenhuma task alocada nesta sprint.
            </p>
          ) : (
            ctrl.memberGroups.map((group) => (
              <div
                key={group.key}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {group.label}
                    </h2>
                    {group.subtitle && (
                      <p className="text-xs text-slate-500">{group.subtitle}</p>
                    )}
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {group.tasks.reduce(
                      (sum, t) => sum + (t.effortPoints ?? 0),
                      0,
                    )}{' '}
                    pts
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {group.tasks.map((task) => (
                    <DailyTaskCard
                      key={task.id}
                      task={task}
                      isEditable={board.isEditable}
                      onChangeStatus={ctrl.updateTaskStatus}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-5 w-5 text-rose-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Impedimentos ({openImpediments.length} aberto(s) ·{' '}
              {resolvedImpediments.length} resolvido(s))
            </h2>
          </div>
        </div>

        {board.isEditable && (
          <form
            onSubmit={onSubmitImpediment}
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
          >
            <input
              type="text"
              required
              minLength={3}
              value={ctrl.impedimentDesc}
              onChange={(e) => ctrl.setImpedimentDesc(e.target.value)}
              placeholder="Descreva o bloqueio levantado na Daily..."
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2 lg:col-span-3"
            />
            <select
              aria-label="Task vinculada ao impedimento"
              value={ctrl.impedimentTaskId}
              onChange={(e) => ctrl.setImpedimentTaskId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
            >
              <option value="">Task (opcional)</option>
              {board.tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
            <select
              aria-label="Membro vinculado ao impedimento"
              value={ctrl.impedimentMemberId}
              onChange={(e) => ctrl.setImpedimentMemberId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
            >
              <option value="">Membro (opcional)</option>
              {board.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={ctrl.isCreatingImpediment}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>Registrar</span>
            </button>
          </form>
        )}

        {board.impediments.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Nenhum impedimento registrado nesta sprint.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {board.impediments.map((imp) => (
              <li
                key={imp.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        imp.status === 'OPEN'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {imp.status === 'OPEN' ? 'Aberto' : 'Resolvido'}
                    </span>
                    <p
                      className={`text-sm ${
                        imp.status === 'RESOLVED'
                          ? 'text-slate-400 line-through'
                          : 'font-medium text-slate-900'
                      }`}
                    >
                      {imp.description}
                    </p>
                  </div>
                  {(imp.task || imp.teamMember) && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {imp.teamMember && `Reportado por ${imp.teamMember.name}`}
                      {imp.teamMember && imp.task && ' · '}
                      {imp.task && `Task: ${imp.task.title}`}
                    </p>
                  )}
                </div>

                {board.isEditable && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        ctrl.toggleImpedimentStatus(imp.id, imp.status)
                      }
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {imp.status === 'OPEN' ? 'Marcar resolvido' : 'Reabrir'}
                    </button>
                    <button
                      type="button"
                      onClick={() => ctrl.deleteImpediment(imp.id)}
                      aria-label="Excluir impedimento"
                      className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
