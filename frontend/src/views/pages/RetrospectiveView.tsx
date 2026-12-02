import {
  AlertCircle,
  CheckSquare,
  History,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useRetrospectiveController } from '../../controllers/useRetrospectiveController';
import type { RetroCategory } from '../../models/types';

const RETRO_COLUMNS: Array<{
  category: RetroCategory;
  title: string;
  placeholder: string;
  accent: string;
}> = [
  {
    category: 'WENT_WELL',
    title: 'O que foi bem',
    placeholder: 'Ex.: Entregas bem quebradas e dailies objetivas...',
    accent: 'border-emerald-200 bg-emerald-50/40',
  },
  {
    category: 'TO_IMPROVE',
    title: 'O que pode melhorar',
    placeholder: 'Ex.: Refinamento técnico antes da Planning...',
    accent: 'border-amber-200 bg-amber-50/40',
  },
  {
    category: 'ACTION_ITEM',
    title: 'Itens de ação',
    placeholder: 'Ex.: Criar checklist de revisão de PR...',
    accent: 'border-indigo-200 bg-indigo-50/40',
  },
];

export function RetrospectiveView() {
  const ctrl = useRetrospectiveController();

  if (ctrl.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Carregando Retrospectiva...</span>
      </div>
    );
  }

  if (ctrl.sprints.length === 0 || !ctrl.retro) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">
          Nenhuma Sprint encontrada para Retrospectiva
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Crie sua primeira sprint em Time & Capacidade para registrar aprendizados
          e ações de melhoria contínua.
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

  const { retro } = ctrl;

  async function onSubmitColumn(event: FormEvent, category: RetroCategory) {
    event.preventDefault();
    if (!ctrl.drafts[category].trim()) return;
    await ctrl.addCard(category);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <select
              aria-label="Selecionar sprint da Retrospectiva"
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
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Sprint Retrospectiva
          </h1>
          <p className="text-sm text-slate-600">
            Registre aprendizados, oportunidades de melhoria e ações contínuas do
            time.
          </p>
        </div>
      </header>

      {ctrl.feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{ctrl.feedback.message}</span>
        </div>
      )}

      {retro.previousPendingActions.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <History className="h-4 w-4 text-amber-700" />
            <h2>
              Ações pendentes da sprint anterior (
              {retro.previousSprint?.name ?? 'Sprint anterior'})
            </h2>
          </div>
          <ul className="mt-3 space-y-2">
            {retro.previousPendingActions.map((card) => (
              <li
                key={card.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm"
              >
                <label className="flex items-center gap-2.5 text-slate-800">
                  <input
                    type="checkbox"
                    checked={card.isCompleted}
                    onChange={() =>
                      ctrl.toggleActionCompleted(card.id, card.isCompleted)
                    }
                    className="rounded border-slate-300 accent-indigo-600"
                  />
                  <span>{card.content}</span>
                  {card.assignee && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {card.assignee.name}
                    </span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-5 lg:grid-cols-3">
        {RETRO_COLUMNS.map((col) => {
          const cards = retro.columns[col.category];
          const Icon =
            col.category === 'WENT_WELL'
              ? Sparkles
              : col.category === 'TO_IMPROVE'
                ? Wrench
                : CheckSquare;

          return (
            <div
              key={col.category}
              className={`flex flex-col rounded-xl border p-4 ${col.accent}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-slate-700" />
                  <h2 className="text-base font-semibold text-slate-900">
                    {col.title} ({cards.length})
                  </h2>
                </div>
              </div>

              <form
                onSubmit={(e) => onSubmitColumn(e, col.category)}
                className="mb-4 space-y-2"
              >
                <textarea
                  rows={2}
                  value={ctrl.drafts[col.category]}
                  onChange={(e) => ctrl.setDraft(col.category, e.target.value)}
                  placeholder={col.placeholder}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />

                <div className="flex items-center justify-between gap-2">
                  {col.category === 'ACTION_ITEM' ? (
                    <select
                      aria-label="Responsável pelo item de ação"
                      value={ctrl.actionAssigneeId}
                      onChange={(e) => ctrl.setActionAssigneeId(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                    >
                      <option value="">Responsável (opcional)</option>
                      {retro.members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span />
                  )}

                  <button
                    type="submit"
                    disabled={ctrl.isSubmitting || !ctrl.drafts[col.category].trim()}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    <span>Adicionar</span>
                  </button>
                </div>
              </form>

              {cards.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Nenhum cartão nesta coluna ainda.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {cards.map((card) => (
                    <li
                      key={card.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-2xs"
                    >
                      <div className="flex items-start gap-2">
                        {col.category === 'ACTION_ITEM' && (
                          <input
                            type="checkbox"
                            aria-label={`Concluir ação: ${card.content}`}
                            checked={card.isCompleted}
                            onChange={() =>
                              ctrl.toggleActionCompleted(card.id, card.isCompleted)
                            }
                            className="mt-1 rounded border-slate-300 accent-indigo-600"
                          />
                        )}
                        <div>
                          <p
                            className={
                              card.isCompleted
                                ? 'text-slate-400 line-through'
                                : 'text-slate-800'
                            }
                          >
                            {card.content}
                          </p>
                          {card.assignee && (
                            <p className="mt-1 text-xs text-slate-500">
                              Responsável: {card.assignee.name}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => ctrl.deleteCard(card.id)}
                        aria-label="Excluir cartão"
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
