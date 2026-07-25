import mongoose, { Schema, models, model } from "mongoose";

const MobileCombustionSchema = new Schema(
  {
    companyId: String,

    assetId: String,

    registryType: {
      type: String,
      enum: ["Vehicle", "Equipment"],
    },

    tier: Number,

    fuelType: String,

    billingStart: Date,

    billingEnd: Date,

    activityDate: Date,

    fuelVolume: Number,

    fuelUnit: String,

    distance: Number,

    distanceUnit: String,

    operatingHours: Number,

    engineKW: Number,

    loadFactor: Number,

    spend: Number,

    currency: String,

    vehicleClass: String,

    equipmentClass: String,

    estimatedVolume: Number,

    calculatedFossilVolume: Number,

    calculatedBiogenicVolume: Number,

    biogenicBlendPercentage: Number,

    scope1Fossil: Number,

    scope1Biogenic: Number,

    memoBiogenicCO2: Number,

    scope3WTT: Number,

    uncertaintyFlag: Boolean,
  },
  {
    timestamps: true,
  }
);

export default models.MobileCombustionRecord ||
  model("MobileCombustionRecord", MobileCombustionSchema);