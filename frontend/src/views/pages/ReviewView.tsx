import {
  AlertCircle,
  CheckCircle2,
  Flag,
  Loader2,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReviewController } from '../../controllers/useReviewController';

export function ReviewView() {
  const ctrl = useReviewController();

  if (ctrl.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Carregando Sprint Review...</span>
      </div>
    );
  }

  if (ctrl.sprints.length === 0 || !ctrl.review) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">
          Nenhuma Sprint encontrada para Review
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Crie uma sprint em Time & Capacidade e conduza a Planning primeiro.
        </p>
        <Link
          to="/team"
          className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Ir para Time & Capacidade
        </Link>
      </div>
    );
  }

  const { review } = ctrl;
  const { metrics } = review;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Selecionar sprint para Review"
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
              {review.sprint.status}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Sprint Review</h1>
          {review.sprint.goal && (
            <p className="text-sm text-slate-600">
              <strong>Sprint Goal:</strong> {review.sprint.goal}
            </p>
          )}
        </div>

        {review.canComplete && (
          <button
            type="button"
            onClick={() => ctrl.setShowCompleteModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Flag className="h-4 w-4" />
            <span>Encerrar Sprint</span>
          </button>
        )}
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

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            Capacidade Inicial
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {metrics.initialCapacityPoints ?? review.sprint.totalCapacityPoints}{' '}
            pts
          </p>
          {metrics.initialCapacityHours !== null && (
            <p className="text-xs text-slate-500">
              {metrics.initialCapacityHours}h focadas
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            Planejado (Snapshot)
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">
            {metrics.plannedPointsSnapshot ?? metrics.currentScopePoints} pts
          </p>
          <p className="text-xs text-slate-500">
            Escopo atual: {metrics.currentScopePoints} pts
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-xs">
          <p className="text-xs font-semibold text-emerald-800 uppercase">
            Entregue (Velocity)
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {metrics.deliveredPoints} pts
          </p>
          <p className="text-xs text-emerald-800">
            {review.deliveredTasks.length} task(s) concluída(s)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            Taxa de Entrega
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {metrics.deliveryRateVsPlannedPercent}%
          </p>
          <p className="text-xs text-slate-500">
            Sobre o compromisso inicial da Planning
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Itens Entregues ({review.deliveredTasks.length})
            </h2>
          </div>
          {review.deliveredTasks.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Nenhuma task concluída nesta sprint.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {review.deliveredTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{task.title}</p>
                    <p className="text-xs text-slate-500">
                      {task.assignee?.name ?? 'Sem responsável'}
                    </p>
                  </div>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                    {task.effortPoints ?? 0} pts
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <XCircle className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Itens Não Concluídos ({review.pendingTasks.length})
            </h2>
          </div>
          {review.pendingTasks.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Nenhuma pendência aberta nesta sprint!
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {review.pendingTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{task.title}</p>
                    <p className="text-xs text-slate-500">
                      {task.assignee?.name ?? 'Sem responsável'} · {task.status}
                    </p>
                  </div>
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
                    {task.effortPoints ?? 0} pts
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {ctrl.showCompleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="complete-sprint-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              id="complete-sprint-title"
              className="text-lg font-bold text-slate-900"
            >
              Encerrar {review.sprint.name}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Velocity final a ser gravada:{' '}
              <strong>{metrics.deliveredPoints} pts</strong>.
            </p>

            {review.pendingTasks.length > 0 ? (
              <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold text-slate-700 uppercase">
                  Destino das {review.pendingTasks.length} task(s) não concluída(s)
                  (Carry-over)
                </p>

                <label className="flex items-center gap-2 text-sm text-slate-800">
                  <input
                    type="radio"
                    name="carry-over"
                    checked={ctrl.carryOverDestination === 'BACKLOG'}
                    onChange={() => ctrl.setCarryOverDestination('BACKLOG')}
                    className="accent-indigo-600"
                  />
                  <span>Devolver para o Backlog</span>
                </label>

                <label
                  className={`flex items-center gap-2 text-sm ${
                    review.planningSprintsAvailable.length === 0
                      ? 'text-slate-400'
                      : 'text-slate-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="carry-over"
                    disabled={review.planningSprintsAvailable.length === 0}
                    checked={ctrl.carryOverDestination === 'NEXT_SPRINT'}
                    onChange={() => ctrl.setCarryOverDestination('NEXT_SPRINT')}
                    className="accent-indigo-600"
                  />
                  <span>Mover para uma Sprint em Planejamento</span>
                </label>

                {ctrl.carryOverDestination === 'NEXT_SPRINT' &&
                  review.planningSprintsAvailable.length > 0 && (
                    <select
                      aria-label="Sprint de destino do carry-over"
                      value={ctrl.targetSprintId}
                      onChange={(e) => ctrl.setTargetSprintId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {review.planningSprintsAvailable.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name} ({sp.startDate} → {sp.endDate})
                        </option>
                      ))}
                    </select>
                  )}
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                Todas as tasks foram concluídas! Nenhum carry-over necessário.
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => ctrl.setShowCompleteModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={ctrl.isCompleting}
                onClick={() => ctrl.confirmCompleteSprint()}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {ctrl.isCompleting && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                <span>Confirmar Encerramento</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
