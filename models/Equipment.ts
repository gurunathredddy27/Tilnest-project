import mongoose, { Schema, models, model } from "mongoose";

export interface IEquipment {
  companyId: string;
  assetId: string;
  equipmentName: string;
  equipmentClass: string;
  manufacturer?: string;
  model?: string;
  engineKW?: number;
  fuelType: string;
  status: "Active" | "Inactive";
  notes?: string;
}

const EquipmentSchema = new Schema<IEquipment>(
  {
    companyId: {
      type: String,
      required: true,
      index: true,
    },

    assetId: {
      type: String,
      required: true,
      unique: true,
    },

    equipmentName: {
      type: String,
      required: true,
    },

    equipmentClass: {
      type: String,
      required: true,
    },

    manufacturer: String,

    model: String,

    engineKW: Number,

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

export default models.Equipment ||
  model<IEquipment>("Equipment", EquipmentSchema);