import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';

describe('LoginPage', () => {
  it('renders sign-in form and demo account shortcut', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByRole('heading', { name: 'OpsDeck' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in with demo account/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /create account/i }));
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
  });

  it('displays server error message when demo login fails offline', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network down'));

    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: /sign in with demo account/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to reach the opsdeck api/i);

    vi.restoreAllMocks();
  });
});
