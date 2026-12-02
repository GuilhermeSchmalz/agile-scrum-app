import { Layers, LogOut } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppNavigationController } from '../../controllers/useAppNavigationController';
import { useAuthController } from '../../controllers/useAuthController';
import { useHealthController } from '../../controllers/useHealthController';

export function AppLayoutView() {
  const navigate = useNavigate();
  const { navItems } = useAppNavigationController();
  const { data: health, isError } = useHealthController();
  const { user, activeWorkspace, logout, isLoggingOut } = useAuthController();

  const sections = ['Cerimônias', 'Planejamento & Time'] as const;

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Layers className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight text-slate-900">
              {activeWorkspace?.name ?? 'Agile Scrum App'}
            </p>
            <p className="text-xs text-slate-500">Cerimônias & Capacidade</p>
          </div>
        </div>

        <nav className="flex-1 space-y-5 px-3 py-4" aria-label="Menu principal">
          {sections.map((section) => (
            <div key={section}>
              <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                {section}
              </p>
              <ul className="space-y-1">
                {navItems
                  .filter((item) => item.section === section)
                  .map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="space-y-3 border-t border-slate-200 p-4 text-xs">
          {user && (
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-slate-500">{user.email}</p>
            </div>
          )}

          <div className="flex items-center justify-between text-slate-600">
            <span>API Backend</span>
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                health && !isError ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health && !isError ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {health && !isError
                ? `Online (DB: ${health.database})`
                : 'Offline / Local'}
            </span>
          </div>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
