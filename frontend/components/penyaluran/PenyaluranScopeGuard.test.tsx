import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PenyaluranScopeGuard } from './PenyaluranScopeGuard';

const { userState, routeState } = vi.hoisted(() => ({
  userState: { current: { id: 'staff-1', role: 'penyaluran', level: 'staff' } },
  routeState: { current: '/penyaluran/data' },
}));
vi.mock('next/navigation', () => ({ usePathname: () => routeState.current }));
vi.mock('@/components/auth/AuthProvider', () => ({ useAuth: () => ({ user: userState.current }) }));

describe('PenyaluranScopeGuard', () => {
  it('allows staff into the transaction landing backed by the assignment scoped API', () => {
    render(<PenyaluranScopeGuard><p>Global records</p></PenyaluranScopeGuard>);
    expect(screen.getByText('Global records')).toBeInTheDocument();
  });

  it('keeps other unscoped child routes denied to staff', () => {
    routeState.current = '/penyaluran/mustahik';
    render(<PenyaluranScopeGuard><p>Global records</p></PenyaluranScopeGuard>);
    expect(screen.getByText(/anda tidak memiliki akses ke ruang kerja ini/i)).toBeInTheDocument();
    expect(screen.queryByText('Global records')).not.toBeInTheDocument();
    routeState.current = '/penyaluran/data';
  });

  it('denies staff the document route directly without assignment-scoped support', () => {
    routeState.current = '/penyaluran/mustahik/dokumen';
    render(<PenyaluranScopeGuard><p>Document preview</p></PenyaluranScopeGuard>);
    expect(screen.getByText(/anda tidak memiliki akses ke ruang kerja ini/i)).toBeInTheDocument();
    expect(screen.queryByText('Document preview')).not.toBeInTheDocument();
    routeState.current = '/penyaluran/data';
  });

  it('denies staff without capability direct access to RKAT/COA', () => {
    routeState.current = '/penyaluran/pengaturan';
    render(<PenyaluranScopeGuard><p>RKAT settings</p></PenyaluranScopeGuard>);
    expect(screen.getByText(/anda tidak memiliki akses ke ruang kerja ini/i)).toBeInTheDocument();
    expect(screen.queryByText('RKAT settings')).not.toBeInTheDocument();
    routeState.current = '/penyaluran/data';
  });

  it('allows the Super Admin view', () => {
    userState.current = { id: 'admin-1', role: 'admin', level: 'admin' };
    render(<PenyaluranScopeGuard><p>Global records</p></PenyaluranScopeGuard>);
    expect(screen.getByText('Global records')).toBeInTheDocument();
  });

  it('allows Division Leader / Waka II view on all routes', () => {
    userState.current = { id: 'leader-1', role: 'penyaluran', level: 'leader' };
    routeState.current = '/penyaluran';
    render(<PenyaluranScopeGuard><p>Global records</p></PenyaluranScopeGuard>);
    expect(screen.getByText('Global records')).toBeInTheDocument();

    routeState.current = '/penyaluran/mustahik';
    render(<PenyaluranScopeGuard><p>Mustahik records</p></PenyaluranScopeGuard>);
    expect(screen.getByText('Mustahik records')).toBeInTheDocument();
    routeState.current = '/penyaluran/data';
  });

  it('limits Pimpinan direct routes to settings and mustahik workflow pages', () => {
    userState.current = { id: 'pimpinan-1', role: 'penyaluran', level: 'pimpinan' };
    routeState.current = '/penyaluran/pengaturan';
    render(<PenyaluranScopeGuard><p>RKAT settings</p></PenyaluranScopeGuard>);
    expect(screen.getByText('RKAT settings')).toBeInTheDocument();
    routeState.current = '/penyaluran/laporan';
    render(<PenyaluranScopeGuard><p>Report data</p></PenyaluranScopeGuard>);
    expect(screen.queryByText('Report data')).not.toBeInTheDocument();
    routeState.current = '/penyaluran/data';
  });

  it('allows finance manager system capability on settings only', () => {
    userState.current = { id: 'finance-1', role: 'keuangan', level: 'manager', capabilities: ['keuangan:system:manage'] };
    routeState.current = '/penyaluran/pengaturan';
    render(<PenyaluranScopeGuard><p>RKAT settings</p></PenyaluranScopeGuard>);
    expect(screen.getByText('RKAT settings')).toBeInTheDocument();
    routeState.current = '/penyaluran/laporan';
    render(<PenyaluranScopeGuard><p>Report data</p></PenyaluranScopeGuard>);
    expect(screen.queryByText('Report data')).not.toBeInTheDocument();
    routeState.current = '/penyaluran/data';
  });

  it('denies non-finance manager direct access to RKAT/COA despite leader normalization', () => {
    userState.current = { id: 'manager-1', role: 'penyaluran', level: 'manager' };
    routeState.current = '/penyaluran/pengaturan';
    render(<PenyaluranScopeGuard><p>RKAT settings</p></PenyaluranScopeGuard>);
    expect(screen.getByText(/anda tidak memiliki akses ke ruang kerja ini/i)).toBeInTheDocument();
    expect(screen.queryByText('RKAT settings')).not.toBeInTheDocument();
    routeState.current = '/penyaluran/data';
  });
});
