import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { FormEvent } from 'react';
import { useBaselineController } from '../../controllers/useBaselineController';

export function BaselineSettingsView() {
  const {
    workspaceName,
    setWorkspaceName,
    defaultSprintDays,
    setDefaultSprintDays,
    defaultHoursPerDay,
    setDefaultHoursPerDay,
    defaultFocusFactor,
    setDefaultFocusFactor,
    hoursPerStoryPoint,
    setHoursPerStoryPoint,
    effortBaselines,
    livePreview,
    feedback,
    isLoading,
    loadError,
    isSaving,
    isResetting,
    updateEntry,
    addEntry,
    removeEntry,
    handleSave,
    handleReset,
  } = useBaselineController();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await handleSave();
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Carregando configurações de baseline e foco...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {loadError}
      </div>
    );
  }

  const focusPercent = Math.round(defaultFocusFactor * 100);

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Módulo US-02 · Capacidade & Calibração</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Baseline Pontos × Horas & Coeficientes de Foco
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure a relação entre horas trabalhadas, fator de foco e Story Points
            para calcular a capacidade real do time na Planning.
          </p>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Salvar Configurações</span>
        </button>
      </header>

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border p-3.5 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">
            Parâmetros Padrão do Time
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="workspaceName"
                className="block text-xs font-semibold text-slate-700 uppercase"
              >
                Nome do Workspace / Time
              </label>
              <input
                id="workspaceName"
                type="text"
                minLength={2}
                required
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="defaultSprintDays"
                className="block text-xs font-semibold text-slate-700 uppercase"
              >
                Duração padrão da Sprint (dias úteis)
              </label>
              <input
                id="defaultSprintDays"
                type="number"
                min={1}
                max={30}
                step={1}
                required
                value={defaultSprintDays}
                onChange={(e) => setDefaultSprintDays(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="defaultHoursPerDay"
                className="block text-xs font-semibold text-slate-700 uppercase"
              >
                Jornada diária padrão (horas/dia)
              </label>
              <input
                id="defaultHoursPerDay"
                type="number"
                min={1}
                max={16}
                step={0.5}
                required
                value={defaultHoursPerDay}
                onChange={(e) => setDefaultHoursPerDay(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="hoursPerStoryPoint"
                className="block text-xs font-semibold text-slate-700 uppercase"
              >
                Horas por Ponto (razão linear / fallback)
              </label>
              <input
                id="hoursPerStoryPoint"
                type="number"
                min={0.5}
                max={40}
                step={0.5}
                required
                value={hoursPerStoryPoint}
                onChange={(e) => setHoursPerStoryPoint(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Usado para converter horas focadas em pontos e para valores fora da
                tabela abaixo.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="defaultFocusFactor"
                  className="block text-xs font-semibold text-slate-700 uppercase"
                >
                  Coeficiente de Foco Padrão
                </label>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                  {focusPercent}% ({defaultFocusFactor.toFixed(2)})
                </span>
              </div>
              <input
                id="defaultFocusFactor"
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={defaultFocusFactor}
                onChange={(e) => setDefaultFocusFactor(Number(e.target.value))}
                className="mt-3 w-full accent-indigo-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                Desconta cerimônias, suporte e interrupções (típico: 65%–80%).
              </p>
            </div>
          </div>
        </section>

        <aside className="flex flex-col justify-between rounded-xl border border-indigo-200 bg-indigo-50/60 p-5">
          <div>
            <h2 className="text-sm font-semibold text-indigo-950">
              Prévia em Tempo Real (1 Membro Full-Time)
            </h2>
            <p className="mt-1 text-xs text-indigo-800">
              Baseado em {defaultSprintDays} dias × {defaultHoursPerDay}h/dia com{' '}
              {focusPercent}% de foco:
            </p>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-2">
                <dt className="text-slate-600">Horas Brutas</dt>
                <dd className="font-semibold text-slate-900">
                  {livePreview.rawHours}h
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-2">
                <dt className="text-slate-600">Horas Focadas ({focusPercent}%)</dt>
                <dd className="font-semibold text-indigo-700">
                  {livePreview.focusedHours}h
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-indigo-600 px-3 py-2.5 text-white">
                <dt className="font-medium">Capacidade / Sprint</dt>
                <dd className="text-lg font-bold">
                  {livePreview.capacityPoints} pts
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-indigo-200 bg-white/80 p-3 text-xs text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <span>
              <strong>RN-05:</strong> Salvar recalcula apenas Backlog e Sprints em{' '}
              <em>Planejamento</em>. Sprints Ativas ou Concluídas preservam seu
              snapshot original.
            </span>
          </div>
        </aside>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Tabela de Equivalência (Story Points × Horas Trabalhadas)
            </h2>
            <p className="text-xs text-slate-500">
              Defina as horas de referência para cada pontuação da escala do time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isResetting}
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restaurar Fibonacci Padrão</span>
            </button>
            <button
              type="button"
              onClick={addEntry}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Adicionar Pontuação</span>
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-2 pr-4">Story Points</th>
                <th className="py-2 pr-4">Horas Estimadas (h)</th>
                <th className="py-2 pr-4">Razão Efetiva</th>
                <th className="py-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {effortBaselines.map((entry, index) => {
                const ratio =
                  entry.storyPoints > 0
                    ? (entry.estimatedHours / entry.storyPoints).toFixed(1)
                    : '—';

                return (
                  <tr key={index}>
                    <td className="py-2.5 pr-4">
                      <input
                        type="number"
                        min={0.5}
                        max={999}
                        step={0.5}
                        required
                        aria-label={`Story points linha ${index + 1}`}
                        value={entry.storyPoints}
                        onChange={(e) =>
                          updateEntry(index, 'storyPoints', Number(e.target.value))
                        }
                        className="w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 pr-4">
                      <input
                        type="number"
                        min={0.5}
                        max={9999}
                        step={0.5}
                        required
                        aria-label={`Horas estimadas linha ${index + 1}`}
                        value={entry.estimatedHours}
                        onChange={(e) =>
                          updateEntry(
                            index,
                            'estimatedHours',
                            Number(e.target.value),
                          )
                        }
                        className="w-32 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">
                      {ratio}h / ponto
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={effortBaselines.length <= 1}
                        onClick={() => removeEntry(index)}
                        aria-label={`Remover linha ${index + 1}`}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remover</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </form>
  );
}
