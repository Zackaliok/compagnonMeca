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

  // The advanced block is optional twice over: hidden until asked for, and
  // every field inside it free to stay empty.
  describe('informations avancées', () => {
    it('stays folded away until the user asks for it', async () => {
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={vi.fn()} />);

      expect(screen.queryByLabelText('Type de moteur')).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: /Informations avancées/ }));

      expect(screen.getByLabelText('Type de moteur')).toBeInTheDocument();
      expect(screen.getByLabelText('Carburant')).toBeInTheDocument();
    });

    it('opens already unfolded when the vehicle carries some', () => {
      renderWithProviders(
        <VehicleForm
          submitLabel="Enregistrer"
          onSubmit={vi.fn()}
          defaultValues={{
            id: 'v1',
            type: 'motorcycle',
            make: 'Suzuki',
            model: 'SV650S',
            currentMileage: 62480,
            cylinders: 2,
            disabledRuleKeys: [],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          }}
        />,
      );

      expect(screen.getByLabelText('Cylindres')).toHaveValue(2);
    });

    it('submits the advanced values alongside the rest', async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={onSubmit} />);

      await userEvent.type(screen.getByLabelText('Marque'), 'Renault');
      await userEvent.type(screen.getByLabelText('Modèle'), 'Clio');
      await userEvent.click(screen.getByRole('button', { name: /Informations avancées/ }));
      await userEvent.selectOptions(screen.getByLabelText('Type de moteur'), 'combustion');
      await userEvent.selectOptions(screen.getByLabelText('Boîte de vitesses'), 'manual');
      await userEvent.type(screen.getByLabelText('Portes'), '5');
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }));

      expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
        engineType: 'combustion',
        gearbox: 'manual',
        doors: 5,
      });
    });

    it('asks a car how many doors it has, and never asks a motorcycle', async () => {
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={vi.fn()} />);
      await userEvent.click(screen.getByRole('button', { name: /Informations avancées/ }));

      expect(screen.getByLabelText('Portes')).toBeInTheDocument();

      await userEvent.selectOptions(screen.getByLabelText('Type'), 'motorcycle');

      expect(screen.queryByLabelText('Portes')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Places')).toBeInTheDocument();
    });

    it('drops the fuel and cylinder questions once the motor is electric', async () => {
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={vi.fn()} />);
      await userEvent.click(screen.getByRole('button', { name: /Informations avancées/ }));

      expect(screen.getByLabelText('Cylindres')).toBeInTheDocument();

      await userEvent.selectOptions(screen.getByLabelText('Type de moteur'), 'electric');

      expect(screen.queryByLabelText('Cylindres')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Carburant')).not.toBeInTheDocument();
      // An electric motor still has both of these.
      expect(screen.getByLabelText('Puissance')).toBeInTheDocument();
      expect(screen.getByLabelText('Couple')).toBeInTheDocument();
    });

    it('fills the blanks from the register on demand, and only the blanks', async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={onSubmit} />);

      await userEvent.selectOptions(screen.getByLabelText('Type'), 'motorcycle');
      await userEvent.type(screen.getByLabelText('Marque'), 'Suzuki');
      await userEvent.type(screen.getByLabelText('Modèle'), 'SV650S');
      await userEvent.click(screen.getByRole('button', { name: /Informations avancées/ }));

      // The user's own figure comes first; the register fills what is left.
      await userEvent.type(screen.getByLabelText('Puissance'), '35');
      await userEvent.click(screen.getByRole('button', { name: 'Compléter depuis le registre' }));

      expect(screen.getByLabelText('Cylindres')).toHaveValue(2);
      expect(screen.getByLabelText('Puissance')).toHaveValue(35);
    });

    it('offers no register prefill for a model it has never heard of', async () => {
      renderWithProviders(<VehicleForm submitLabel="Ajouter" onSubmit={vi.fn()} />);

      await userEvent.type(screen.getByLabelText('Marque'), 'Ural');
      await userEvent.type(screen.getByLabelText('Modèle'), 'Gear Up');
      await userEvent.click(screen.getByRole('button', { name: /Informations avancées/ }));

      expect(
        screen.queryByRole('button', { name: 'Compléter depuis le registre' }),
      ).not.toBeInTheDocument();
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
