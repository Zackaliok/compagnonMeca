import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { VehicleForm } from './VehicleForm';

import { renderWithProviders, screen } from '@/test-utils';


describe('VehicleForm', () => {
  it('renders all fields with the submit label', () => {
    renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={vi.fn()} />);

    expect(screen.getByLabelText('Marque')).toBeInTheDocument();
    expect(screen.getByLabelText('Modèle')).toBeInTheDocument();
    expect(screen.getByLabelText('Kilométrage actuel')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajouter' })).toBeInTheDocument();
  });

  it('shows a validation error and does not submit when make/model are empty', async () => {
    const onSubmit = vi.fn();
    renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }));

    expect(await screen.findByText('La marque est requis')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits with the entered values once required fields are valid', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Marque'), 'Suzuki');
    await userEvent.type(screen.getByLabelText('Modèle'), 'SV650S');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }));

    // react-hook-form's handleSubmit also forwards the native submit event
    // as a second argument, so only the parsed data (first argument) is
    // asserted on here.
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      make: 'Suzuki',
      model: 'SV650S',
      type: 'car',
    });
  });
});
