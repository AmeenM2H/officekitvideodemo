import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Users, HelpCircle, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../BrandLogo';

const navItems = [
  { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { name: "Manage FAQ's", path: '/admin/faqs', icon: HelpCircle },
  { name: 'Admin Users', path: '/admin/users', icon: Users },
];

function matchPath(pathname: string, path: string) {
  if (path === '/admin/dashboard') {
    return pathname === '/admin' || pathname === '/admin/dashboard';
  }
  if (path === '/admin/faqs') {
    return (
      pathname.startsWith('/admin/faqs') ||
      pathname.startsWith('/admin/videos') ||
      pathname.startsWith('/admin/upload') ||
      pathname.startsWith('/admin/manage') ||
      pathname.startsWith('/admin/edit')
    );
  }
  return pathname.startsWith(path);
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, profile } = useAuth();

  const getHeaderTitle = () => {
    if (location.pathname === '/admin' || location.pathname.startsWith('/admin/dashboard')) {
      return 'Dashboard';
    }
    if (
      location.pathname.startsWith('/admin/faqs') ||
      location.pathname.startsWith('/admin/videos') ||
      location.pathname.startsWith('/admin/upload') ||
      location.pathname.startsWith('/admin/manage') ||
      location.pathname.startsWith('/admin/edit')
    ) {
      return "Manage FAQ's";
    }
    if (location.pathname.startsWith('/admin/users')) return 'Admin Users';
    return 'Dashboard';
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-white flex font-sans text-slate-900">
      <aside className="w-[220px] bg-white border-r border-slate-200 flex flex-col fixed h-full z-20">
        <div className="h-14 flex items-center px-4 border-b border-slate-100">
          <BrandLogo to="/admin/dashboard" size="sm" />
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const isActive = matchPath(location.pathname, item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:bg-brand-50 hover:text-brand-600'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors"
          >
            <ExternalLink className="w-[18px] h-[18px] text-slate-400" />
            Public Site
          </Link>
        </div>
      </aside>

      <div className="flex-1 ml-[220px] flex flex-col min-h-screen">
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-10">
          <h1 className="text-[15px] font-semibold text-slate-800">{getHeaderTitle()}</h1>
          <div className="flex items-center gap-3">
            {profile && (
              <span className="hidden sm:block text-sm text-slate-500 truncate max-w-[200px]">
                {profile.email}
              </span>
            )}
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </header>
        <main className="flex-1 p-6 bg-white">{children}</main>
      </div>
    </div>
  );
}
