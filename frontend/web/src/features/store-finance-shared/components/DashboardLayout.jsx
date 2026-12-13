export default function DashboardLayout({
  role,
  navigation,
  activePage,
  onNavigate,
  userName,
  onLogout,
  isDemo = false,
  children,
}) {
  return (
    <div className="min-h-screen bg-green-50/70 text-slate-900">

      <a
        href="#pivo-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-4"
      >
        Skip to main content
      </a>

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-8">

          <div className="flex items-center gap-4">
            <span className="text-3xl font-extrabold tracking-tight text-orange-700">
              PIVO
            </span>

            <div className="border-l border-slate-200 pl-4">
              <p className="font-semibold text-slate-900">
                Distribution Management
              </p>
              <p className="text-sm text-slate-600">
                {role} workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 font-bold text-green-900"
              >
                {role
                  .split(' ')
                  .map((word) => word[0])
                  .join('')}
              </div>

              <div>
                <p className="text-sm font-semibold">
                  {userName || role}
                </p>
                <p className="text-xs text-slate-600">
                  {role}
                </p>
              </div>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
              >
                Sign out
              </button>
            )}
          </div>

        </div>
      </header>

      <div className="lg:flex">

        {/* Navigation */}
        <aside className="border-b border-slate-200 bg-white p-4 lg:min-h-[calc(100vh-81px)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">

          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
            Workspace
          </p>

          <nav
            aria-label={`${role} navigation`}
            className="flex flex-wrap gap-2 lg:flex-col"
          >
            {navigation.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={
                  activePage === item.id ? 'page' : undefined
                }
                className={`rounded-lg border-l-4 px-4 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 ${
                  activePage === item.id
                    ? 'border-green-800 bg-green-100 text-green-900'
                    : 'border-transparent text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

        </aside>

        {/* Main content */}
        <main
          id="pivo-main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"
        >
          {isDemo && (
            <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
              <strong>Development preview:</strong> Demonstration
              data only. Changes are not connected to the live database.
            </div>
          )}

          {children}
        </main>

      </div>
    </div>
  );
}
