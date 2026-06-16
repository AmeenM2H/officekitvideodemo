import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Mail, Globe } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const WEBSITE_URL = 'https://www.officekithr.com/';
const CONTACT_URL = 'https://www.officekithr.com/contact';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo to="/" size="md" />
          <Link
            to="/admin/login"
            className="text-sm font-medium text-slate-500 hover:text-brand-600 transition-colors"
          >
            Admin
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-lg">
              <h2 className="text-lg font-bold text-slate-900">Need more details?</h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                For product demos, pricing, HRMS features, payroll compliance, or any questions not covered
                in these guides — visit OfficeKit HR or get in touch with our team.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <a
                href={WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-600 text-white text-sm font-semibold rounded-lg hover:bg-brand-700 transition-colors"
              >
                <Globe className="w-4 h-4" />
                Visit officekithr.com
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
              <a
                href={CONTACT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-brand-600 text-sm font-semibold rounded-lg border border-brand-200 hover:bg-brand-50 transition-colors"
              >
                <Mail className="w-4 h-4" />
                Contact us
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p>Officekithr Product Guide — video help for HR topics</p>
            <div className="flex items-center gap-4">
              <a
                href={WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-brand-600 transition-colors"
              >
                Website
              </a>
              <a
                href={CONTACT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-brand-600 transition-colors"
              >
                Contact
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
