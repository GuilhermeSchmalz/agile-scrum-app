import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GripVertical,
  Loader2,
  Play,
  Save,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { usePlanningController } from '../../controllers/usePlanningController';
import type { ScrumTask, SprintMemberAllocation } from '../../models/types';
import { CapacityBarView } from '../components/CapacityBarView';

function DroppableColumn({
  id,
  title,
  hint,
  accent,
  children,
}: {
  id: string;
  title: string;
  hint: string;
  accent?: boolean;
  children: ReactNode;
}) {
  const { isOver, setNodeRef } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-xl border p-4 shadow-xs transition-colors ${
        isOver
          ? 'border-indigo-500 bg-indigo-50/40'
          : accent
            ? 'border-indigo-200 bg-white'
            : 'border-slate-200 bg-white'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <span className="text-xs text-slate-500">{hint}</span>
      </div>
      {children}
    </div>
  );
}

function DraggablePlanningCard({
  task,
  source,
  disabled,
  children,
}: {
  task: ScrumTask;
  source: 'backlog' | 'sprint';
  disabled: boolean;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      data: { source },
      disabled,
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border border-slate-200 bg-white p-3 transition-shadow ${
        isDragging ? 'z-20 opacity-85 shadow-lg ring-2 ring-indigo-500' : ''
      }`}
    >
      <div className="flex items-start gap-2">
        {!disabled && (
          <button
            type="button"
            {...listeners}
            {...attributes}
            aria-label={`Arrastar ${task.title}`}
            className="mt-0.5 cursor-grab text-slate-400 hover:text-slate-700 active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </li>
  );
}

function InlineTaskEditors({
  task,
  members,
  disabled,
  getEstimatedHours,
  onPointsChange,
  onAssigneeChange,
}: {
  task: ScrumTask;
  members: SprintMemberAllocation[];
  disabled: boolean;
  getEstimatedHours: (points: number | null) => number;
  onPointsChange: (points: number | null) => void;
  onAssigneeChange: (assigneeId: string | null) => void;
}) {
  const hours = task.estimatedHours ?? getEstimatedHours(task.effortPoints);
  const isUnestimated = task.effortPoints === null || task.effortPoints <= 0;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <div className="flex items-center gap-1">
        <input
          type="number"
          min={0.5}
          max={999}
          step={0.5}
          disabled={disabled}
          list="planning-points-presets"
          aria-label={`Pontos da task ${task.title}`}
          defaultValue={task.effortPoints ?? ''}
          key={`${task.id}-${task.effortPoints ?? 'none'}`}
          onBlur={(e) => {
            const raw = e.target.value.trim();
            const next = raw === '' ? null : Number(raw);
            if (next !== task.effortPoints) {
              onPointsChange(
                next !== null && Number.isFinite(next) && next > 0 ? next : null,
              );
            }
          }}
          placeholder="pts"
          className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 disabled:bg-slate-100"
        />
        <span className="text-[11px] text-slate-500">
          {isUnestimated ? (
            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">
              Sem pontos
            </span>
          ) : (
            `${hours}h`
          )}
        </span>
      </div>

      <select
        aria-label={`Responsável da task ${task.title}`}
        disabled={disabled}
        value={task.assigneeId ?? ''}
        onChange={(e) => onAssigneeChange(e.target.value || null)}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 disabled:bg-slate-100"
      >
        <option value="">Sem responsável</option>
        {members.map((member) => (
          <option key={member.teamMemberId} value={member.teamMemberId}>
            {member.memberName} ({member.roleTitle})
          </option>
        ))}
      </select>
    </div>
  );
}

export function PlanningView() {
  const ctrl = usePlanningController();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const source = active.data.current?.source as 'backlog' | 'sprint' | undefined;
    const taskId = String(active.id);

    if (over.id === 'drop-sprint' && source === 'backlog') {
      ctrl.moveTaskToSprint(taskId);
    } else if (over.id === 'drop-backlog' && source === 'sprint') {
      ctrl.moveTaskToBacklog(taskId);
    }
  }

  if (ctrl.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Carregando Sprint Planning...</span>
      </div>
    );
  }

  if (ctrl.sprints.length === 0) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">
          Nenhuma Sprint criada ainda
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Cadastre os membros do time e crie sua primeira Sprint em Planejamento para
          conduzir a Sprint Planning.
        </p>
        <Link
          to="/team"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <span>Ir para Time & Capacidade</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  if (!ctrl.board) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {ctrl.loadError ?? 'Não foi possível carregar os dados da Planning.'}
      </div>
    );
  }

  const { board } = ctrl;
  const { capacitySummary } = board;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <datalist id="planning-points-presets">
        {ctrl.baselinePresets.map((pt) => (
          <option key={pt} value={pt} />
        ))}
      </datalist>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Selecionar sprint para Planning"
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

            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                board.sprint.status === 'PLANNING'
                  ? 'bg-indigo-50 text-indigo-700'
                  : board.sprint.status === 'ACTIVE'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              {board.sprint.status}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Sprint Planning</h1>
          <p className="text-xs text-slate-500">
            {board.sprint.startDate} até {board.sprint.endDate} ·{' '}
            {board.sprint.workingDays} dias úteis
            {board.sprint.plannedPointsSnapshot !== null &&
              ` · Snapshot inicial: ${board.sprint.plannedPointsSnapshot} pts`}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-80">
            <label
              htmlFor="sprint-goal"
              className="block text-xs font-semibold text-slate-600 uppercase"
            >
              Sprint Goal
            </label>
            <div className="mt-1 flex items-center gap-1.5">
              <input
                id="sprint-goal"
                type="text"
                disabled={!ctrl.canEditBoard}
                value={ctrl.sprintGoal}
                onChange={(e) => ctrl.setSprintGoal(e.target.value)}
                placeholder="Qual o objetivo central desta sprint?"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none disabled:bg-slate-100"
              />
              {ctrl.canEditBoard && ctrl.isGoalDirty && (
                <button
                  type="button"
                  disabled={ctrl.isSavingGoal}
                  onClick={() => ctrl.saveSprintGoal()}
                  aria-label="Salvar Sprint Goal"
                  className="inline-flex shrink-0 items-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50"
                >
                  <Save className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {ctrl.canStartSprint && (
            <button
              type="button"
              onClick={() => ctrl.setShowStartModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Play className="h-4 w-4" />
              <span>Iniciar Sprint</span>
            </button>
          )}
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

      <section aria-label="Capacidade total da Sprint">
        <CapacityBarView
          title="Capacidade Consolidada da Sprint"
          subtitle={`Saldo: ${
            capacitySummary.remainingPoints >= 0
              ? `+${capacitySummary.remainingPoints}`
              : capacitySummary.remainingPoints
          } pts · Sem responsável: ${capacitySummary.unassignedTaskCount} (${
            capacitySummary.unassignedPoints
          } pts) · Sem estimativa: ${capacitySummary.unestimatedTaskCount}`}
          usedPoints={capacitySummary.committedPoints}
          capacityPoints={capacitySummary.totalCapacityPoints}
          usedHours={capacitySummary.committedHours}
          capacityHours={capacitySummary.totalCapacityHours}
          utilizationPercent={capacitySummary.utilizationPercent}
          status={capacitySummary.status}
        />
      </section>

      <section
        aria-label="Barra de carga individual por membro"
        className="space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Users className="h-4 w-4 text-indigo-600" />
            <h2>Carga Individual por Membro</h2>
          </div>
          <Link
            to="/team"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Ajustar férias / foco por membro
          </Link>
        </div>

        {capacitySummary.memberLoads.length === 0 ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            Nenhum membro alocado nesta sprint. Adicione participantes em{' '}
            <Link to="/team" className="font-semibold underline">
              Time & Capacidade
            </Link>
            .
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {capacitySummary.memberLoads.map((member) => (
              <CapacityBarView
                key={member.teamMemberId}
                title={member.memberName}
                subtitle={member.roleTitle}
                usedPoints={member.assignedPoints}
                capacityPoints={member.capacityPoints}
                usedHours={member.assignedHours}
                capacityHours={member.capacityHours}
                utilizationPercent={member.utilizationPercent}
                status={member.status}
                compact
              />
            ))}
          </div>
        )}
      </section>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <section className="grid gap-6 lg:grid-cols-2">
          <DroppableColumn
            id="drop-backlog"
            title={`Backlog (${board.backlogTasks.length})`}
            hint="Arraste para a sprint ou clique em + Sprint"
          >
            {board.backlogTasks.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Backlog vazio. Crie tasks em{' '}
                <Link to="/backlog" className="font-semibold text-indigo-600 underline">
                  Backlog & Tasks
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-2.5">
                {board.backlogTasks.map((task) => (
                  <DraggablePlanningCard
                    key={task.id}
                    task={task}
                    source="backlog"
                    disabled={!ctrl.canEditBoard}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900">
                        {task.title}
                      </p>
                      {ctrl.canEditBoard && (
                        <button
                          type="button"
                          onClick={() => ctrl.moveTaskToSprint(task.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          <span>Sprint</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <InlineTaskEditors
                      task={task}
                      members={board.members}
                      disabled={!ctrl.canEditBoard}
                      getEstimatedHours={ctrl.getEstimatedHours}
                      onPointsChange={(pts) => ctrl.updateTaskPoints(task.id, pts)}
                      onAssigneeChange={(memberId) =>
                        ctrl.assignTaskMember(task.id, memberId)
                      }
                    />
                  </DraggablePlanningCard>
                ))}
              </ul>
            )}
          </DroppableColumn>

          <DroppableColumn
            id="drop-sprint"
            title={`Sprint Comprometida (${board.sprintTasks.length})`}
            hint="Solte tasks aqui · Edição otimista em tempo real"
            accent
          >
            {board.sprintTasks.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Arraste tasks do Backlog para cá para compor o escopo da sprint.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {board.sprintTasks.map((task) => (
                  <DraggablePlanningCard
                    key={task.id}
                    task={task}
                    source="sprint"
                    disabled={!ctrl.canEditBoard}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900">
                        {task.title}
                      </p>
                      {ctrl.canEditBoard && (
                        <button
                          type="button"
                          onClick={() => ctrl.moveTaskToBacklog(task.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          <span>Backlog</span>
                        </button>
                      )}
                    </div>
                    <InlineTaskEditors
                      task={task}
                      members={board.members}
                      disabled={!ctrl.canEditBoard}
                      getEstimatedHours={ctrl.getEstimatedHours}
                      onPointsChange={(pts) => ctrl.updateTaskPoints(task.id, pts)}
                      onAssigneeChange={(memberId) =>
                        ctrl.assignTaskMember(task.id, memberId)
                      }
                    />
                  </DraggablePlanningCard>
                ))}
              </ul>
            )}
          </DroppableColumn>
        </section>
      </DndContext>

      {ctrl.showStartModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="start-sprint-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              id="start-sprint-title"
              className="text-lg font-bold text-slate-900"
            >
              Iniciar {board.sprint.name}?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Ao iniciar, o sistema congelará o snapshot inicial (
              <strong>{capacitySummary.committedPoints} pts</strong> planejados /{' '}
              <strong>{capacitySummary.totalCapacityPoints} pts</strong> de
              capacidade ·{' '}
              <strong>{capacitySummary.totalCapacityHours}h</strong> focadas).
            </p>

            {board.startWarnings.length > 0 && (
              <div className="mt-4 space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Alertas de Planejamento (RN-04 — não bloqueiam início)</span>
                </div>
                <ul className="list-disc space-y-1 pl-5 text-xs text-amber-900">
                  {board.startWarnings.map((warning) => (
                    <li key={warning.code}>{warning.message}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => ctrl.setShowStartModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={ctrl.isStartingSprint}
                onClick={() => ctrl.confirmStartSprint()}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {ctrl.isStartingSprint && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                <span>Confirmar e Iniciar Sprint</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
