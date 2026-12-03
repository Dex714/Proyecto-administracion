/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useState } from 'react';
import { AppShell } from '@/src/components/AppShell';
import { ToastContainer } from '@/src/components/ui';
import { AppProvider, useApp } from '@/src/context/AppContext';
import { LandingPage } from '@/src/pages/LandingPage';

const InscripcionPage = lazy(() =>
  import('@/src/pages/InscripcionPage').then((m) => ({ default: m.InscripcionPage }))
);
const LoginPage = lazy(() =>
  import('@/src/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = lazy(() =>
  import('@/src/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ClientesPage = lazy(() =>
  import('@/src/pages/ClientesPage').then((m) => ({ default: m.ClientesPage }))
);
const EmpleadosPage = lazy(() =>
  import('@/src/pages/EmpleadosPage').then((m) => ({ default: m.EmpleadosPage }))
);
const RegistroEmpleadoPage = lazy(() =>
  import('@/src/pages/EmpleadosPage').then((m) => ({
    default: m.RegistroEmpleadoPage,
  }))
);
const PlanesMembresiasPage = lazy(() =>
  import('@/src/pages/PlanesMembresiasPage').then((m) => ({
    default: m.PlanesMembresiasPage,
  }))
);
const RegistroMembresiaPage = lazy(() =>
  import('@/src/pages/PlanesMembresiasPage').then((m) => ({
    default: m.RegistroMembresiaPage,
  }))
);
const PagosHistorialPage = lazy(() =>
  import('@/src/pages/PagosHistorialPage').then((m) => ({
    default: m.PagosHistorialPage,
  }))
);
const RegistroPagoPage = lazy(() =>
  import('@/src/pages/PagosHistorialPage').then((m) => ({
    default: m.RegistroPagoPage,
  }))
);
const AsistenciasPage = lazy(() =>
  import('@/src/pages/AsistenciasPage').then((m) => ({ default: m.AsistenciasPage }))
);
const ClasesPage = lazy(() =>
  import('@/src/pages/ClasesPage').then((m) => ({ default: m.ClasesPage }))
);
const RegistroClasePage = lazy(() =>
  import('@/src/pages/ClasesPage').then((m) => ({ default: m.RegistroClasePage }))
);
const RutinasEjerciciosPage = lazy(() =>
  import('@/src/pages/RutinasEjerciciosPage').then((m) => ({
    default: m.RutinasEjerciciosPage,
  }))
);
const RegistroRutinaPage = lazy(() =>
  import('@/src/pages/RutinasEjerciciosPage').then((m) => ({
    default: m.RegistroRutinaPage,
  }))
);
const EquiposPage = lazy(() =>
  import('@/src/pages/EquiposPage').then((m) => ({ default: m.EquiposPage }))
);
const RegistroEquipoPage = lazy(() =>
  import('@/src/pages/EquiposPage').then((m) => ({ default: m.RegistroEquipoPage }))
);
const MantenimientoPage = lazy(() =>
  import('@/src/pages/MantenimientoPage').then((m) => ({
    default: m.MantenimientoPage,
  }))
);
const RegistroMantenimientoPage = lazy(() =>
  import('@/src/pages/MantenimientoPage').then((m) => ({
    default: m.RegistroMantenimientoPage,
  }))
);
const ProductosPage = lazy(() =>
  import('@/src/pages/ProductosPage').then((m) => ({ default: m.ProductosPage }))
);
const RegistroProductoPage = lazy(() =>
  import('@/src/pages/ProductosPage').then((m) => ({
    default: m.RegistroProductoPage,
  }))
);
const VentasPOSPage = lazy(() =>
  import('@/src/pages/VentasPOSPage').then((m) => ({ default: m.VentasPOSPage }))
);

function RouteSkeleton() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-8">
      <div className="w-full max-w-2xl space-y-3">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[#1C2029]" />
        <div className="h-32 w-full animate-pulse rounded-xl bg-[#161920] border border-[#2E3340]" />
      </div>
    </div>
  );
}

function AppRouter() {
  const { route, navigate, isStaffSession, isAdmin } = useApp();
  const [selectedPlanForSignup, setSelectedPlanForSignup] = useState<number | null>(
    null
  );
  const [selectedMembershipForPayment, setSelectedMembershipForPayment] = useState<
    number | null
  >(null);

  if (route === 'landing') {
    return (
      <LandingPage
        onSelectPlanForSignup={(planId) => {
          setSelectedPlanForSignup(planId);
          navigate('inscripcion');
        }}
      />
    );
  }

  if (route === 'inscripcion') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        <InscripcionPage preselectedPlanId={selectedPlanForSignup} />
      </Suspense>
    );
  }

  if (route === 'login' || !isStaffSession) {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        <LoginPage />
      </Suspense>
    );
  }

  // Dedicated Sub-Form Views (SubFormShell)
  if (route === 'empleados_nuevo') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        {isAdmin ? (
          <RegistroEmpleadoPage />
        ) : (
          <AppShell>
            <DashboardPage />
          </AppShell>
        )}
      </Suspense>
    );
  }
  if (route === 'membresias_nueva') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        <RegistroMembresiaPage />
      </Suspense>
    );
  }
  if (route === 'pagos_nuevo') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        {isAdmin ? (
          <RegistroPagoPage
            preselectedMembershipId={selectedMembershipForPayment}
            onClearPreselection={() => setSelectedMembershipForPayment(null)}
          />
        ) : (
          <AppShell>
            <DashboardPage />
          </AppShell>
        )}
      </Suspense>
    );
  }
  if (route === 'clases_nueva') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        <RegistroClasePage />
      </Suspense>
    );
  }
  if (route === 'rutinas_nueva') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        <RegistroRutinaPage />
      </Suspense>
    );
  }
  if (route === 'equipos_nuevo') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        <RegistroEquipoPage />
      </Suspense>
    );
  }
  if (route === 'mantenimiento_nuevo') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        <RegistroMantenimientoPage />
      </Suspense>
    );
  }
  if (route === 'productos_nuevo') {
    return (
      <Suspense fallback={<RouteSkeleton />}>
        <RegistroProductoPage />
      </Suspense>
    );
  }

  // Standard Sidebar App Views
  return (
    <AppShell>
      <Suspense fallback={<RouteSkeleton />}>
        {route === 'dashboard' && <DashboardPage />}
        {route === 'clientes' && <ClientesPage />}
        {route === 'empleados' && (isAdmin ? <EmpleadosPage /> : <DashboardPage />)}
        {route === 'planes' && (
          <PlanesMembresiasPage
            onStartPaymentForMembership={(idMem) => {
              setSelectedMembershipForPayment(idMem);
              navigate('pagos_nuevo');
            }}
          />
        )}
        {route === 'pagos' && (isAdmin ? <PagosHistorialPage /> : <DashboardPage />)}
        {route === 'asistencias' && <AsistenciasPage />}
        {route === 'clases' && <ClasesPage />}
        {route === 'rutinas' && <RutinasEjerciciosPage />}
        {route === 'equipos' && <EquiposPage />}
        {route === 'mantenimiento' && <MantenimientoPage />}
        {route === 'productos' && <ProductosPage />}
        {route === 'ventas' && <VentasPOSPage />}
      </Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
      <ToastContainer />
    </AppProvider>
  );
}
