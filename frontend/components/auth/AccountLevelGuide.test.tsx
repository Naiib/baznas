import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, expect, it, vi } from 'vitest';
import { getAccountLevelDetails, getAccountLevelLabel, normalizeAccessActor, canAccessActor } from './access';
import { AccountLevelBadge } from './AccountLevelBadge';
import { AccountLevelGuideModal } from './AccountLevelGuideModal';

describe('Account Level System & Capabilities Matrix', () => {
  it('correctly maps all 6 distinct account levels with systematic details', () => {
    // Level 1: Staff
    const staff = getAccountLevelDetails('staff', 'penyaluran', 'Bidang Penyaluran');
    expect(staff.levelNumber).toBe(1);
    expect(staff.badgeLabel).toBe('Level 1 · Staff');
    expect(staff.powers.length).toBeGreaterThan(0);
    expect(staff.limitations.length).toBeGreaterThan(0);

    // Level 2: PIC
    const pic = getAccountLevelDetails('pic', 'penerimaan', 'Bidang Penerimaan');
    expect(pic.levelNumber).toBe(2);
    expect(pic.badgeLabel).toBe('Level 2 · PIC');

    // Level 3: Manager
    const manager = getAccountLevelDetails('manager', 'keuangan', 'Divisi Keuangan');
    expect(manager.levelNumber).toBe(3);
    expect(manager.badgeLabel).toBe('Level 3 · Manager');

    // Level 4: Pelaksana (Surveyor)
    const pelaksana = getAccountLevelDetails('pelaksana', 'surveyor', 'Tim Asesmen');
    expect(pelaksana.levelNumber).toBe(4);
    expect(pelaksana.badgeLabel).toBe('Level 4 · Pelaksana (Surveyor)');

    // Level 4: Audit (SPI)
    const audit = getAccountLevelDetails('audit', 'audit', 'Satuan Pengawas Internal');
    expect(audit.levelNumber).toBe(4);
    expect(audit.badgeLabel).toBe('Level 4 · Audit (SPI)');
    expect(audit.limitations).toContain(
      'Kewenangan murni READ-ONLY (dilarang melakukan mutasi data, persetujuan operasional, atau eksekusi pencairan kas)'
    );

    // Level 5: Pimpinan
    const pimpinan = getAccountLevelDetails('pimpinan', 'pimpinan', 'Pimpinan BAZNAS');
    expect(pimpinan.levelNumber).toBe(5);
    expect(pimpinan.badgeLabel).toBe('Level 5 · Pimpinan');

    // Level 6: Super Admin
    const superAdmin = getAccountLevelDetails('super_admin', 'admin', 'IT');
    expect(superAdmin.levelNumber).toBe(6);
    expect(superAdmin.badgeLabel).toBe('Level 6 · Super Admin');
  });

  it('provides precise account level labels separating Pelaksana vs Audit', () => {
    expect(getAccountLevelLabel('staff')).toBe('Level 1 · Staff');
    expect(getAccountLevelLabel('pic')).toBe('Level 2 · PIC');
    expect(getAccountLevelLabel('manager')).toBe('Level 3 · Manager');
    expect(getAccountLevelLabel('pelaksana')).toBe('Level 4 · Pelaksana (Surveyor)');
    expect(getAccountLevelLabel('audit')).toBe('Level 4 · Audit (SPI)');
    expect(getAccountLevelLabel('pimpinan')).toBe('Level 5 · Pimpinan');
    expect(getAccountLevelLabel('super_admin')).toBe('Level 6 · Super Admin');
    expect(getAccountLevelLabel('admin', 'admin')).toBe('Level 6 · Super Admin');
  });

  it('normalizes access actor with proper boolean flags for all roles and levels', () => {
    const adminActor = normalizeAccessActor({ role: 'admin', level: 'super_admin' });
    expect(adminActor.isAdmin).toBe(true);

    const pimpinanActor = normalizeAccessActor({ role: 'pimpinan', level: 'pimpinan' });
    expect(pimpinanActor.isPimpinan).toBe(true);
    expect(pimpinanActor.isLeader).toBe(true);

    const auditActor = normalizeAccessActor({ role: 'audit', level: 'audit' });
    expect(auditActor.isAudit).toBe(true);

    const financeActor = normalizeAccessActor({ role: 'keuangan', level: 'manager', division: 'Divisi Keuangan' });
    expect(financeActor.isKeuangan).toBe(true);
  });

  it('authorizes multi-division access according to allowedRoles', () => {
    const pimpinan = { role: 'pimpinan', level: 'pimpinan' };
    expect(canAccessActor(pimpinan, ['penerimaan', 'penyaluran', 'pimpinan'])).toBe(true);

    const audit = { role: 'audit', level: 'audit' };
    expect(canAccessActor(audit, ['audit'])).toBe(true);
    expect(canAccessActor(audit, ['admin', 'penerimaan', 'audit'])).toBe(true);
  });
});

describe('AccountLevelBadge UI Component', () => {
  it('renders badge label correctly and triggers onOpenGuide callback when clicked', () => {
    const onOpenGuide = vi.fn();
    render(
      <AccountLevelBadge
        user={{
          id: 'user-1',
          name: 'Ahmad Staff',
          email: 'staff@baznas.go.id',
          role: 'penyaluran',
          level: 'staff',
          division: 'Bidang Penyaluran',
        }}
        onOpenGuide={onOpenGuide}
      />
    );

    expect(screen.getByText('Level 1 · Staff')).toBeInTheDocument();
    const guideBtn = screen.getByRole('button', { name: /lihat panduan/i });
    fireEvent.click(guideBtn);
    expect(onOpenGuide).toHaveBeenCalledTimes(1);
  });
});

describe('AccountLevelGuideModal UI Component', () => {
  it('renders modal dialog with 6 account levels and switches level view on click', () => {
    const onClose = vi.fn();
    render(
      <AccountLevelGuideModal
        currentUser={{
          id: 'user-1',
          name: 'Drs. Danni Budianto',
          email: 'penyaluran@baznas.go.id',
          role: 'penyaluran',
          level: 'leader',
          division: 'Bidang Pendistribusian',
        }}
        onClose={onClose}
      />
    );

    expect(screen.getByRole('heading', { name: /sistem 6 tingkatan akun & matriks hak akses/i })).toBeInTheDocument();
    expect(screen.getByText(/akun aktif anda:/i)).toBeInTheDocument();

    // Check level items on the left nav
    expect(screen.getByRole('button', { name: /level 1: staff/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /level 2: pic/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /level 3: manager/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /level 4: pelaksana/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /level 4: audit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /level 5: pimpinan/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /level 6: super admin/i })).toBeInTheDocument();

    // Click on Level 4: Audit (SPI)
    const auditBtn = screen.getByRole('button', { name: /level 4: audit/i });
    fireEvent.click(auditBtn);
    expect(screen.getByText('Satuan Pengawas Internal (SPI)')).toBeInTheDocument();
    expect(screen.getByText(/kewenangan murni read-only/i)).toBeInTheDocument();

    // Click on Level 6: Super Admin
    const superAdminBtn = screen.getByRole('button', { name: /level 6: super admin/i });
    fireEvent.click(superAdminBtn);
    expect(screen.getByText('Super Administrator SIM BAZNAS')).toBeInTheDocument();

    // Close button
    const closeBtn = screen.getByRole('button', { name: 'Tutup panduan' });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
