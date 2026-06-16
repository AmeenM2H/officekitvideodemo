import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
export function PublicLayout({ children }: {children: React.ReactNode;}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-brand-600 p-1.5 rounded-lg">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">
              OfficeKit{' '}
              <span className="text-brand-600 font-medium">Learning Hub</span>
            </span>
          </Link>
          <Link
            to="/admin/login"
            className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
            
            Admin
          </Link>
        </div>
      </header>
      <main className="flex-1 flex flex-col">{children}</main>
    </div>);

}