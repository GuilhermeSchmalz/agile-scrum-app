interface ModulePlaceholderViewProps {
  title: string;
  description: string;
  stories: string[];
}

export function ModulePlaceholderView({
  title,
  description,
  stories,
}: ModulePlaceholderViewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="text-sm text-slate-600">{description}</p>
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">
          Histórias de Usuário mapeadas para este módulo
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          {stories.map((story) => (
            <li key={story}>{story}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
