import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IncidentDetailPage } from '../pages/IncidentDetailPage.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: { id: 'u99', name: 'Muni', email: 'muni@opsdeck.dev', role: 'responder' },
  }),
}));

const mockIncident = {
  _id: '507f1f77bcf86cd799439011',
  incidentKey: 'INC-1001',
  title: 'Primary Postgres pool saturated',
  description: 'Connections maxed out during peak load.',
  severity: 'P1',
  status: 'investigating',
  rootCause: '',
  resolutionNotes: '',
  serviceId: { _id: 'svc1', name: 'Primary Postgres', healthStatus: 'outage' },
  runbookId: {
    _id: 'rb1',
    title: 'Pool Recovery',
    summary: 'Inspect active locks and pools.',
    steps: [{ order: 1, title: 'Check pools', commandOrNote: 'SHOW POOLS;' }],
  },
  assigneeId: { _id: 'u1', name: 'Alex Rivera' },
  reportedBy: { _id: 'u2', name: 'Priya Nair' },
  createdAt: '2026-12-24T08:00:00.000Z',
  timeline: [
    {
      _id: 't1',
      action: 'CREATED',
      message: 'Incident INC-1001 opened',
      authorName: 'Priya Nair',
      createdAt: '2026-12-24T08:00:00.000Z',
    },
  ],
};

describe('IncidentDetailPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires root cause summary before submitting resolution gate', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('/incidents/507f1f77bcf86cd799439011')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, data: mockIncident }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ success: true, data: [] }),
      });
    });

    render(
      <MemoryRouter initialEntries={['/incidents/507f1f77bcf86cd799439011']}>
        <Routes>
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Primary Postgres pool saturated')).toBeInTheDocument();
    expect(screen.getByText('SHOW POOLS;')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /mark resolved/i }));
    expect(screen.getByText(/resolution gate — root cause required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/root cause summary/i), 'Too short');
    await user.click(screen.getByRole('button', { name: /confirm resolution/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 10 characters/i);
  });

  it('allows assigning the incident to the signed-in user', async () => {
    const user = userEvent.setup();

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = String(input);
      if (url.includes('/incidents/507f1f77bcf86cd799439011') && init?.method === 'PATCH') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: { ...mockIncident, assigneeId: { _id: 'u99', name: 'Muni' } },
          }),
        });
      }
      if (url.includes('/incidents/507f1f77bcf86cd799439011')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, data: mockIncident }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ success: true, data: [] }),
      });
    });

    render(
      <MemoryRouter initialEntries={['/incidents/507f1f77bcf86cd799439011']}>
        <Routes>
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    const assignBtn = await screen.findByRole('button', { name: /assign to me/i });
    await user.click(assignBtn);

    expect(await screen.findByText('Muni')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/incidents/507f1f77bcf86cd799439011'),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ assigneeId: 'u99' }),
      })
    );
  });
});
