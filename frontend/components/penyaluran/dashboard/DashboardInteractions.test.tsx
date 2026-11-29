import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ImpactMetrics } from './ImpactMetrics';
import { ProgramImpactGrid } from './ProgramImpactGrid';
import { getDashboardData } from './dashboard-data';

describe('dashboard summary interactions', () => {
  const data = getDashboardData('30d');

  it('opens a useful detail for a metric with an explicit rupiah amount', () => {
    render(<ImpactMetrics data={data} />);
    fireEvent.click(screen.getByRole('button', { name: /Realisasi ZIS/i }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Sumber & konteks');
    expect(screen.getByRole('dialog')).toHaveTextContent('Rp');
  });

  it('opens allocation and recipient detail for each pillar card', () => {
    render(<ProgramImpactGrid data={data} />);
    for (const program of data.programs) {
      fireEvent.click(screen.getByRole('button', { name: `Rincian ${program.name}` }));
      expect(screen.getByRole('dialog')).toHaveTextContent('Kriteria penerima');
      fireEvent.click(screen.getByRole('button', { name: 'Tutup rincian' }));
    }
  });
});
