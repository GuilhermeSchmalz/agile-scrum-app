import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Save,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useSprintCapacityController } from '../../controllers/useSprintCapacityController';
import { useTeamController } from '../../controllers/useTeamController';
import { previewSprintMemberRow } from '../../models/sprintModel';
import type {
  SprintCapacityMemberItem,
  UpsertSprintCapacityPayload,
} from '../../models/types';

type ActiveTab = 'members' | 'sprint-capacity';

function SprintCapacityRow({
  item,
  hoursPerStoryPoint,
  isEditable,
  isBusy,
  onSave,
  onRemove,
}: {
  item: SprintCapacityMemberItem;
  hoursPerStoryPoint: number;
  isEditable: boolean;
  isBusy: boolean;
  onSave: (memberId: string, payload: UpsertSprintCapacityPayload) => Promise<unknown>;
  onRemove: (memberId: string) => Promise<unknown>;
}) {
  const [availableDays, setAvailableDays] = useState(item.availableDays);
  const [hoursPerDay, setHoursPerDay] = useState(item.hoursPerDay);
  const [focusFactor, setFocusFactor] = useState(item.focusFactor);
  const [overrideText, setOverrideText] = useState(
    item.manualPointsOverride !== null ? String(item.manualPointsOverride) : '',
  );

  useEffect(() => {
    setAvailableDays(item.availableDays);
    setHoursPerDay(item.hoursPerDay);
    setFocusFactor(item.focusFactor);
    setOverrideText(
      item.manualPointsOverride !== null ? String(item.manualPointsOverride) : '',
    );
  }, [item]);

  const parsedOverride =
    overrideText.trim() === '' ? null : Number(overrideText.trim());

  const preview = previewSprintMemberRow({
    availableDays,
    hoursPerDay,
    focusFactor,
    hoursPerStoryPoint,
    manualPointsOverride:
      parsedOverride !== null && Number.isFinite(parsedOverride)
        ? parsedOverride
        : null,
  });

  const isDirty =
    availableDays !== item.availableDays ||
    hoursPerDay !== item.hoursPerDay ||
    Math.abs(focusFactor - item.focusFactor) > 1e-6 ||
    parsedOverride !== item.manualPointsOverride;

  async function handleSaveRow() {
    await onSave(item.teamMemberId, {
      availableDays,
      hoursPerDay,
      focusFactor,
      manualPointsOverride:
        parsedOverride !== null && Number.isFinite(parsedOverride)
          ? parsedOverride
          : null,
    });
  }

  return (
    <tr>
      <td className="py-3 pr-3">
        <p className="font-semibold text-slate-900">{item.memberName}</p>
        <p className="text-xs text-slate-500">
          {item.roleTitle}
          {!item.memberIsActive && ' · Inativo'}
        </p>
      </td>
      <td className="py-3 pr-3">
        <input
          type="number"
          min={0}
          max={60}
          step={0.5}
          disabled={!isEditable}
          aria-label={`Dias disponíveis de ${item.memberName}`}
          value={availableDays}
          onChange={(e) => setAvailableDays(Number(e.target.value))}
          className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100"
        />
      </td>
      <td className="py-3 pr-3">
        <input
          type="number"
          min={1}
          max={16}
          step={0.5}
          disabled={!isEditable}
          aria-label={`Horas por dia de ${item.memberName}`}
          value={hoursPerDay}
          onChange={(e) => setHoursPerDay(Number(e.target.value))}
          className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100"
        />
      </td>
      <td className="py-3 pr-3">
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={10}
            max={100}
            step={5}
            disabled={!isEditable}
            aria-label={`Fator de foco percentual de ${item.memberName}`}
            value={Math.round(focusFactor * 100)}
            onChange={(e) => setFocusFactor(Number(e.target.value) / 100)}
            className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100"
          />
          <span className="text-xs text-slate-500">%</span>
        </div>
      </td>
      <td className="py-3 pr-3 text-xs text-slate-600">
        <div>{preview.rawHours}h brutas</div>
        <div className="font-semibold text-indigo-700">
          {preview.focusedHours}h focadas
        </div>
      </td>
      <td className="py-3 pr-3">
        <input
          type="number"
          min={0}
          max={999}
          step={0.5}
          disabled={!isEditable}
          placeholder={`Auto (${preview.calculatedPoints})`}
          aria-label={`Override manual de pontos de ${item.memberName}`}
          value={overrideText}
          onChange={(e) => setOverrideText(e.target.value)}
          className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100"
        />
      </td>
      <td className="py-3 pr-3">
        <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
          {preview.effectivePoints} pts
        </span>
      </td>
      <td className="py-3 text-right">
        {isEditable && (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={!isDirty || isBusy}
              onClick={handleSaveRow}
              className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Salvar</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRemove(item.teamMemberId)}
              aria-label={`Remover ${item.memberName} da sprint`}
              className="inline-flex items-center rounded-md p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}

export function TeamCapacityView() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('members');
  const team = useTeamController();
  const sprintCap = useSprintCapacityController();

  async function onSubmitMember(event: FormEvent) {
    event.preventDefault();
    await team.handleSubmit();
  }

  async function onSubmitCreateSprint(event: FormEvent) {
    event.preventDefault();
    await sprintCap.createSprint();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            <Users className="h-3.5 w-3.5" />
            <span>Épico 2 · US-03 & US-04</span>
          </span>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Time & Capacidade por Sprint
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Gerencie membros com seus coeficientes de foco individuais e ajuste
            disponibilidade real (férias, folgas e feriados) em cada sprint.
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-sm font-medium shadow-xs"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'members'}
            onClick={() => setActiveTab('members')}
            className={`rounded-md px-3.5 py-1.5 transition-colors ${
              activeTab === 'members'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Membros do Time ({team.members.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sprint-capacity'}
            onClick={() => setActiveTab('sprint-capacity')}
            className={`rounded-md px-3.5 py-1.5 transition-colors ${
              activeTab === 'sprint-capacity'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Capacidade por Sprint ({sprintCap.sprints.length})
          </button>
        </div>
      </header>

      {activeTab === 'members' && (
        <div className="space-y-6">
          {team.feedback && (
            <div
              role="status"
              className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
                team.feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {team.feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{team.feedback.message}</span>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={onSubmitMember}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  {team.editingMemberId ? 'Editar Membro' : 'Cadastrar Novo Membro'}
                </h2>
                {team.editingMemberId && (
                  <button
                    type="button"
                    onClick={team.resetForm}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="member-name"
                    className="block text-xs font-semibold text-slate-700 uppercase"
                  >
                    Nome
                  </label>
                  <input
                    id="member-name"
                    type="text"
                    required
                    minLength={2}
                    value={team.name}
                    onChange={(e) => team.setName(e.target.value)}
                    placeholder="Ex.: Ana Silva"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="member-role"
                    className="block text-xs font-semibold text-slate-700 uppercase"
                  >
                    Papel / Especialidade
                  </label>
                  <input
                    id="member-role"
                    type="text"
                    required
                    minLength={2}
                    value={team.roleTitle}
                    onChange={(e) => team.setRoleTitle(e.target.value)}
                    placeholder="Ex.: Backend, Frontend, QA, Tech Lead"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="member-hours"
                    className="block text-xs font-semibold text-slate-700 uppercase"
                  >
                    Jornada padrão (horas/dia)
                  </label>
                  <input
                    id="member-hours"
                    type="number"
                    min={1}
                    max={16}
                    step={0.5}
                    required
                    value={team.defaultHoursPerDay}
                    onChange={(e) => team.setDefaultHoursPerDay(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 uppercase">
                    <input
                      type="checkbox"
                      checked={team.useCustomFocus}
                      onChange={(e) => team.setUseCustomFocus(e.target.checked)}
                      className="rounded border-slate-300 accent-indigo-600"
                    />
                    <span>Usar fator de foco individual</span>
                  </label>

                  {team.useCustomFocus ? (
                    <div className="mt-2 flex items-center gap-3">
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={team.customFocusFactor}
                        onChange={(e) =>
                          team.setCustomFocusFactor(Number(e.target.value))
                        }
                        className="w-full accent-indigo-600"
                      />
                      <span className="shrink-0 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                        {Math.round(team.customFocusFactor * 100)}%
                      </span>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      Herdando fator padrão do workspace:{' '}
                      <strong>{Math.round(team.workspaceFocus * 100)}%</strong>
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={team.isSubmitting}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {team.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                <span>
                  {team.editingMemberId ? 'Salvar Alterações' : 'Adicionar Membro'}
                </span>
              </button>
            </form>

            <aside className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-5">
              <h2 className="text-sm font-semibold text-indigo-950">
                Prévia da Capacidade Padrão
              </h2>
              <p className="mt-1 text-xs text-indigo-800">
                Para uma sprint padrão de {team.workspaceSprintDays} dias úteis:
              </p>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between rounded-lg bg-white/80 px-3 py-2">
                  <dt className="text-slate-600">Horas Brutas</dt>
                  <dd className="font-semibold text-slate-900">
                    {team.formPreview.rawHours}h
                  </dd>
                </div>
                <div className="flex justify-between rounded-lg bg-white/80 px-3 py-2">
                  <dt className="text-slate-600">Horas Focadas</dt>
                  <dd className="font-semibold text-indigo-700">
                    {team.formPreview.focusedHours}h
                  </dd>
                </div>
                <div className="flex justify-between rounded-lg bg-indigo-600 px-3 py-2.5 text-white">
                  <dt className="font-medium">Capacidade / Sprint</dt>
                  <dd className="text-base font-bold">
                    {team.formPreview.points} pts
                  </dd>
                </div>
              </dl>
            </aside>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Membros Cadastrados
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={team.includeInactive}
                  onChange={(e) => team.setIncludeInactive(e.target.checked)}
                  className="rounded border-slate-300 accent-indigo-600"
                />
                <span>Exibir inativos</span>
              </label>
            </div>

            {team.isLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Carregando membros...</span>
              </div>
            ) : team.members.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Nenhum membro cadastrado ainda. Adicione o primeiro membro acima.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                      <th className="py-2 pr-3">Membro</th>
                      <th className="py-2 pr-3">Jornada</th>
                      <th className="py-2 pr-3">Fator de Foco</th>
                      <th className="py-2 pr-3">Capacidade Padrão</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {team.members.map((member) => (
                      <tr key={member.id} className={!member.isActive ? 'opacity-60' : ''}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{member.name}</p>
                          <p className="text-xs text-slate-500">{member.roleTitle}</p>
                        </td>
                        <td className="py-3 pr-3 text-slate-700">
                          {member.defaultHoursPerDay}h/dia
                        </td>
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-slate-900">
                            {Math.round(member.effectiveFocusFactor * 100)}%
                          </span>
                          <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                            {member.inheritsWorkspaceFocus ? 'Herdado' : 'Individual'}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-xs text-slate-600">
                          <strong className="text-slate-900">
                            {member.defaultCapacity.points} pts
                          </strong>{' '}
                          ({member.defaultCapacity.focusedHours}h focadas)
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              member.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {member.isActive ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => team.startEditing(member)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => team.toggleMemberActive(member)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {member.isActive ? (
                                <>
                                  <UserMinus className="h-3.5 w-3.5 text-rose-600" />
                                  <span>Inativar</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                  <span>Reativar</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'sprint-capacity' && (
        <div className="space-y-6">
          {sprintCap.feedback && (
            <div
              role="status"
              className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
                sprintCap.feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {sprintCap.feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{sprintCap.feedback.message}</span>
            </div>
          )}

          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              <CalendarDays className="h-5 w-5 text-indigo-600" />
              <label
                htmlFor="sprint-select"
                className="text-xs font-semibold text-slate-600 uppercase"
              >
                Sprint selecionada
              </label>
              <select
                id="sprint-select"
                value={sprintCap.selectedSprintId ?? ''}
                onChange={(e) => sprintCap.setSelectedSprintId(e.target.value || null)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900"
              >
                {sprintCap.sprints.length === 0 && (
                  <option value="">Nenhuma sprint criada</option>
                )}
                {sprintCap.sprints.map((sprint) => (
                  <option key={sprint.id} value={sprint.id}>
                    {sprint.name} ({sprint.status} · {sprint.totalCapacityPoints} pts)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => sprintCap.setShowCreateForm(!sprintCap.showCreateForm)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>Nova Sprint</span>
            </button>
          </section>

          {sprintCap.showCreateForm && (
            <form
              onSubmit={onSubmitCreateSprint}
              className="space-y-4 rounded-xl border border-indigo-200 bg-white p-5 shadow-xs"
            >
              <h2 className="text-base font-semibold text-slate-900">
                Criar Nova Sprint (pré-aloca todos os membros ativos)
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="new-sprint-name"
                    className="block text-xs font-semibold text-slate-700 uppercase"
                  >
                    Nome da Sprint
                  </label>
                  <input
                    id="new-sprint-name"
                    type="text"
                    required
                    minLength={2}
                    value={sprintCap.newSprintName}
                    onChange={(e) => sprintCap.setNewSprintName(e.target.value)}
                    placeholder="Ex.: Sprint 14"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-sprint-start"
                    className="block text-xs font-semibold text-slate-700 uppercase"
                  >
                    Início
                  </label>
                  <input
                    id="new-sprint-start"
                    type="date"
                    required
                    value={sprintCap.newStartDate}
                    onChange={(e) =>
                      sprintCap.handleDateChange(e.target.value, sprintCap.newEndDate)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-sprint-end"
                    className="block text-xs font-semibold text-slate-700 uppercase"
                  >
                    Término
                  </label>
                  <input
                    id="new-sprint-end"
                    type="date"
                    required
                    value={sprintCap.newEndDate}
                    onChange={(e) =>
                      sprintCap.handleDateChange(sprintCap.newStartDate, e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-sprint-days"
                    className="block text-xs font-semibold text-slate-700 uppercase"
                  >
                    Dias úteis (editável p/ feriados)
                  </label>
                  <input
                    id="new-sprint-days"
                    type="number"
                    min={1}
                    max={60}
                    required
                    value={sprintCap.newWorkingDays}
                    onChange={(e) => sprintCap.setNewWorkingDays(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="new-sprint-goal"
                    className="block text-xs font-semibold text-slate-700 uppercase"
                  >
                    Sprint Goal (opcional)
                  </label>
                  <input
                    id="new-sprint-goal"
                    type="text"
                    value={sprintCap.newSprintGoal}
                    onChange={(e) => sprintCap.setNewSprintGoal(e.target.value)}
                    placeholder="Objetivo principal da sprint"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={sprintCap.isCreatingSprint}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {sprintCap.isCreatingSprint && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>Criar Sprint</span>
                </button>
                <button
                  type="button"
                  onClick={() => sprintCap.setShowCreateForm(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          {sprintCap.capacityDetail && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    Horas Brutas Totais
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {sprintCap.capacityDetail.totals.rawHours}h
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    Horas Focadas Totais
                  </p>
                  <p className="mt-1 text-2xl font-bold text-indigo-700">
                    {sprintCap.capacityDetail.totals.focusedHours}h
                  </p>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-600 p-4 text-white shadow-xs">
                  <p className="text-xs font-semibold text-indigo-100 uppercase">
                    Capacidade Total da Sprint
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {sprintCap.capacityDetail.totals.capacityPoints} pts
                  </p>
                </div>
              </div>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Disponibilidade Individual — {sprintCap.capacityDetail.sprint.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {sprintCap.capacityDetail.sprint.startDate} até{' '}
                      {sprintCap.capacityDetail.sprint.endDate} ·{' '}
                      {sprintCap.capacityDetail.sprint.workingDays} dias úteis ·{' '}
                      {sprintCap.capacityDetail.isEditable
                        ? 'Editável (Planejamento)'
                        : 'Somente leitura (RN-05)'}
                    </p>
                  </div>

                  {sprintCap.capacityDetail.isEditable &&
                    sprintCap.capacityDetail.availableMembersToAdd.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">Adicionar membro:</span>
                        {sprintCap.capacityDetail.availableMembersToAdd.map((member) => (
                          <button
                            key={member.id}
                            type="button"
                            disabled={sprintCap.isUpdatingCapacity}
                            onClick={() => sprintCap.addMemberToSprint(member)}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>{member.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                </div>

                {sprintCap.capacityDetail.members.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Nenhum membro alocado nesta sprint. Cadastre membros ativos ou
                    adicione participantes acima.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                          <th className="py-2 pr-3">Membro</th>
                          <th className="py-2 pr-3">Dias Disp.</th>
                          <th className="py-2 pr-3">Horas/Dia</th>
                          <th className="py-2 pr-3">Foco</th>
                          <th className="py-2 pr-3">Horas</th>
                          <th className="py-2 pr-3">Override (pts)</th>
                          <th className="py-2 pr-3">Efetivo</th>
                          <th className="py-2 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sprintCap.capacityDetail.members.map((item) => (
                          <SprintCapacityRow
                            key={item.id}
                            item={item}
                            hoursPerStoryPoint={
                              sprintCap.capacityDetail!.hoursPerStoryPoint
                            }
                            isEditable={sprintCap.capacityDetail!.isEditable}
                            isBusy={sprintCap.isUpdatingCapacity}
                            onSave={sprintCap.saveMemberCapacity}
                            onRemove={sprintCap.removeMemberFromSprint}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
}
