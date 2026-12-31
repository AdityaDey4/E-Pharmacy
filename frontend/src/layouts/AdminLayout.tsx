import { LayoutDashboard } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'

// Later phases add their sections here as the pages are built.
const sections = [{ to: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard }]

export function AdminLayout() {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:gap-8">
      <nav aria-label="Admin" className="md:w-52 md:shrink-0">
        <ul className="flex flex-wrap gap-1 md:flex-col">
          {sections.map(({ to, label, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${
                    isActive ? 'bg-brand text-brand-foreground' : 'hover:bg-muted'
                  }`
                }
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
