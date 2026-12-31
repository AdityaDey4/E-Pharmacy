import { BrowserRouter, Route, Routes } from 'react-router'
import { HealthPage } from '@/pages/HealthPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* The home page shows health until the catalogue arrives in Phase 2. */}
        <Route path="/" element={<HealthPage />} />
        <Route path="*" element={<p className="p-6">Page not found</p>} />
      </Routes>
    </BrowserRouter>
  )
}
