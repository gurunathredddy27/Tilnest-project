import mongoose, { Schema, models, model } from "mongoose";

export interface IVehicle {
  companyId: string;
  assetId: string;
  name: string;
  registrationNumber: string;
  vehicleClass: string;
  manufacturer?: string;
  model?: string;
  year?: number;
  fuelType: string;
  status: "Active" | "Inactive";
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const VehicleSchema = new Schema<IVehicle>(
  {
    companyId: { type: String, required: true, index: true },

    assetId: {
      type: String,
      required: true,
      unique: true,
    },

    name: { type: String, required: true },

    registrationNumber: {
      type: String,
      required: true,
    },

    vehicleClass: {
      type: String,
      required: true,
    },

    manufacturer: String,

    model: String,

    year: Number,

    fuelType: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      default: "Active",
    },

    notes: String,
  },
  {
    timestamps: true,
  }
);

export default models.Vehicle ||
  model<IVehicle>("Vehicle", VehicleSchema);