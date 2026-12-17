import { Link, Outlet } from 'react-router-dom';

interface NavLink {
  to: string;
  label: string;
}

interface LayoutViewProps {
  userName: string | undefined;
  navLinks: NavLink[];
  activePath: string;
  onLogout: () => void;
}

export function LayoutView({ userName, navLinks, activePath, onLogout }: LayoutViewProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b border-slate-200 shadow-sm">
        {/* Celular: logo e Sair na 1ª linha, abas na 2ª (largura total). A partir de sm: uma linha só. */}
        <div className="max-w-[1600px] mx-auto px-3 sm:px-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-8 sm:h-16">
          <span className="text-sky-600 font-bold text-lg tracking-tight h-12 sm:h-auto flex items-center">MyGoals</span>
          <nav className="order-last sm:order-none w-full sm:w-auto sm:flex-1 flex gap-1 pb-2 sm:pb-0">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`flex-1 sm:flex-none text-center px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                  activePath.startsWith(link.to)
                    ? 'bg-sky-50 text-sky-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 min-w-0">
            <span className="hidden sm:inline text-sm text-slate-500 truncate">{userName}</span>
            <button
              onClick={onLogout}
              className="text-sm px-3 py-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
