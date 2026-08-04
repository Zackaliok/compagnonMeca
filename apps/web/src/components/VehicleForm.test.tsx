import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/test-utils';

import { VehicleForm } from './VehicleForm';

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

  // The <datalist> is a suggestion list, not a constraint — these check that
  // it follows the type and the brand, and that it never blocks a save.
  describe('brand and model suggestions', () => {
    function optionsOf(listId: string) {
      return [...document.querySelectorAll<HTMLOptionElement>(`#${listId} option`)].map(
        (option) => option.value,
      );
    }

    it('offers the car brands by default and switches to motorcycles with the type', async () => {
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={vi.fn()} />);

      expect(optionsOf('make-suggestions')).toContain('Renault');
      expect(optionsOf('make-suggestions')).not.toContain('Ducati');

      await userEvent.selectOptions(screen.getByLabelText('Type'), 'motorcycle');

      expect(optionsOf('make-suggestions')).toContain('Ducati');
      expect(optionsOf('make-suggestions')).not.toContain('Renault');
    });

    it('fills the model suggestions from the brand that was typed', async () => {
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={vi.fn()} />);

      expect(optionsOf('model-suggestions')).toEqual([]);

      await userEvent.type(screen.getByLabelText('Marque'), 'Renault');

      expect(optionsOf('model-suggestions')).toContain('Clio');
    });

    it('offers nothing for a type that has no catalogue', async () => {
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={vi.fn()} />);

      await userEvent.selectOptions(screen.getByLabelText('Type'), 'bicycle');

      expect(optionsOf('make-suggestions')).toEqual([]);
    });

    it('still submits a brand that is not in the catalogue', async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={onSubmit} />);

      await userEvent.type(screen.getByLabelText('Marque'), 'Ural');
      await userEvent.type(screen.getByLabelText('Modèle'), 'Gear Up');
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }));

      expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ make: 'Ural', model: 'Gear Up' });
    });
  });
});
