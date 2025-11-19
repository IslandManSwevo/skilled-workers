import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

const AdminDashboard = lazy(() => import('@/pages/AdminDashboard').then((mod) => ({ default: mod.AdminDashboard })));
const TechnicianPortal = lazy(() => import('@/pages/TechnicianPortal').then((mod) => ({ default: mod.TechnicianPortal })));

function App() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-bahama-sand text-bahama-navy">Loading…</div>}>
      <Routes>
        <Route path="/" element={<AdminDashboard />} />
        <Route path="/tech/:jobId/:token" element={<TechnicianPortal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
