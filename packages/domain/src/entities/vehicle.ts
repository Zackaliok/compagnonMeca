import type { z } from 'zod';

import type { VehicleInput, vehicleSchema } from '../schemas/vehicle.schema';

export type { VehicleInput } from '../schemas/vehicle.schema';
export type Vehicle = z.infer<typeof vehicleSchema>;

/** Fields a repository accepts to create a vehicle — id/createdAt/updatedAt are system-generated. */
export type NewVehicleInput = VehicleInput;

/** v1 uses full-replace edits (the form re-submits every editable field), not partial patches. */
export type UpdateVehicleInput = VehicleInput;
