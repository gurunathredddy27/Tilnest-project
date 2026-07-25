"use client";

import { useState, useMemo, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import { buildEfMetadata } from "@/lib/ghg/ef-metadata";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import { calculateBusinessTravel } from "@/lib/ghg/businessTravelEngine";
import type { Bucket, Tier, FlightLeg, CabinClass, FuelType, RoadFuelType, EngineType, HotelSegment } from "@/lib/ghg/businessTravelEngine";
import type { EFCategory } from "@/scripts/ef-parsers/types";
import EmissionFactorBlock from "../shared/EmissionFactorBlock";
import DataExceptions from "../shared/DataExceptions";
import LiveCalcPreview from "../shared/LiveCalcPreview";
import GatewayFooter from "../shared/GatewayFooter";

type Step = "bucket" | "tier" | "entry" | "result";

type Props = { onComplete: () => void; onCancel: () => void; defaultFinancialYear?: string; editRecord?: any | null };

const BUCKETS: { value: Bucket; label: string; icon: string; desc: string }[] = [
  { value: "AIR_TRAVEL", label: "Air Travel", icon: "✈", desc: "Scope 3.6 — Flights, connections, SAF" },
  { value: "ROAD_RAIL", label: "Road & Rail", icon: "🚗", desc: "Scope 3.6 — Taxi, rental, train, ride-hail" },
  { value: "ACCOMMODATION", label: "Accommodation", icon: "🏨", desc: "Scope 3.6 — Hotel nights, CHSB benchmarks" },
  { value: "EVENT_SPACE", label: "Event & Meeting Spaces", icon: "🏢", desc: "Scope 3.6 — Floor area, duration, CHSB" },
];

const TIER_OPTIONS: { value: Tier; label: string; desc: string }[] = [
  { value: "TIER_1", label: "Tier 1 — Actual Data (Gold)", desc: "Direct fuel / property-specific data" },
  { value: "TIER_2", label: "Tier 2 — Distance / Benchmark (Silver)", desc: "Distance-based or CHSB 2026 benchmark" },
  { value: "TIER_3", label: "Tier 3 — Spend-Based (Bronze)", desc: "EEIO factors from ticket / rental cost" },
];

const VEHICLE_OPTIONS = ["PASSENGER_CAR", "TAXI", "RIDE_HAIL", "RENTAL_CAR", "BUS", "NATIONAL_RAIL", "SUBWAY", "MOTORCYCLE", "OTHER"];
const COUNTRY_OPTIONS = ["US", "GB", "DE", "FR", "IT", "ES", "NL", "BE", "CH", "AT", "SE", "DK", "NO", "FI", "PT", "IE", "PL", "JP", "CN", "IN", "BR", "MX", "CA", "AU", "SG", "AE", "SA", "ZA"];
const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "JPY", "CHF", "INR", "SGD", "AED", "BRL", "CAD"];
const CABIN_OPTIONS: { value: CabinClass; label: string }[] = [
  { value: "ECONOMY", label: "Economy" },
  { value: "PREMIUM_ECONOMY", label: "Premium Economy" },
  { value: "BUSINESS", label: "Business" },
  { value: "FIRST", label: "First" },
];
const FUEL_OPTIONS: { value: FuelType; label: string }[] = [
  { value: "JET_A", label: "Jet A" },
  { value: "SAF_BLEND", label: "SAF Blend" },
];
const ROAD_FUEL_OPTIONS: { value: RoadFuelType; label: string }[] = [
  { value: "PETROL", label: "Petrol" },
  { value: "DIESEL", label: "Diesel" },
  { value: "ELECTRICITY", label: "Electricity" },
];
const ENGINE_OPTIONS: { value: EngineType; label: string }[] = [
  { value: "ICE", label: "ICE (Internal Combustion)" },
  { value: "HYBRID", label: "Hybrid" },
  { value: "EV", label: "Electric Vehicle" },
];
const SEGMENT_OPTIONS: { value: HotelSegment; label: string }[] = [
  { value: "ECONOMY", label: "Economy" },
  { value: "MIDSCALE", label: "Midscale" },
  { value: "UPSCALE", label: "Upscale" },
  { value: "LUXURY", label: "Luxury" },
];

const n = (v: any) => Number(v);

export default function BusinessTravelGateway({ onComplete, onCancel, defaultFinancialYear, editRecord }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "bucket");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);

  // Populate form from editRecord — read from inputSnapshot (user input), not result objects
  useEffect(() => {
    if (!editRecord) return;
    const b = editRecord.bucket as Bucket;
    setBucket(b);
    setLabel(editRecord.label || "");
    setFinancialYear(editRecord.financialYear || defaultFinancialYear || "FY2026");

    const storedTier = editRecord.tier as Tier;
    if (storedTier) setTier(storedTier);

    if (editRecord.efMetadata) {
      setEfMetadata(buildEfMetadata(editRecord.efMetadata));
    }

    const snapshot = editRecord.inputSnapshot || {};
    const rec = snapshot.airTravel || snapshot.roadRail || snapshot.accommodation || snapshot.eventSpace || {};

    if (b === "AIR_TRAVEL") {
      setAirline(rec.airline || "");
      setFlightId(rec.flightId || "");
      setFuelType((rec.fuelType as FuelType) || "JET_A");
      setCabinClass((rec.cabinClass as CabinClass) || "ECONOMY");
      setRfOverride(rec.rfOverride || undefined);
      setFuelVolume(rec.fuelVolume ?? 0);
      setSafPct(rec.safPct ? rec.safPct * 100 : 0);
      setHasSafEvidence(rec.hasSafEvidence || false);
      setSafFileName(rec.safEvidenceUrl || "");
      if (rec.legs) setLegs(rec.legs);
      if (rec.spend) {
        setTicketCost(rec.spend.ticketCost ?? 0);
        setCurrency(rec.spend.currency || "USD");
        setTaxIncluded(rec.spend.taxIncluded || false);
        setSpendYear(rec.spend.spendYear ?? 2026);
      }
    } else if (b === "ROAD_RAIL") {
      setVehicleType(rec.vehicleType || "PASSENGER_CAR");
      setRoadFuelType((rec.roadFuelType as RoadFuelType) || "DIESEL");
      setEngineType((rec.engineType as EngineType) || undefined);
      setTransportType(rec.transportType || "");
      setIsRideHail(rec.isRideHail || false);
      setRoadFuelVolume(rec.fuelVolume ?? 0);
      setKwh(rec.kWh ?? 0);
      setDistance(rec.distance ?? 0);
      if (rec.spend) {
        setTicketCost(rec.spend.ticketCost ?? 0);
        setCurrency(rec.spend.currency || "USD");
        setTaxIncluded(rec.spend.taxIncluded || false);
        setSpendYear(rec.spend.spendYear ?? 2026);
      }
    } else if (b === "ACCOMMODATION") {
      setHotelName(rec.hotelName || "");
      setCountry(rec.country || "");
      setCity(rec.city || "");
      setStarRating(rec.starRating || 3);
      setHotelSegment((rec.hotelSegment as HotelSegment) || "MIDSCALE");
      setNightsStayed(rec.nightsStayed ?? 0);
      setPropertyEF(rec.propertySpecificEF ?? 0);
      setRoomsOccupied(rec.roomsOccupied ?? 0);
      setNights(rec.nights ?? 0);
      if (rec.spend) {
        setTicketCost(rec.spend.ticketCost ?? 0);
        setCurrency(rec.spend.currency || "USD");
        setTaxIncluded(rec.spend.taxIncluded || false);
        setSpendYear(rec.spend.spendYear ?? 2026);
      }
    } else if (b === "EVENT_SPACE") {
      setEventName(rec.eventName || "");
      setVenueName(rec.venueName || "");
      setCountry(rec.country || "");
      setCity(rec.city || "");
      setStarRating(rec.starRating || 3);
      setReportedCarbon(rec.reportedCarbon ?? 0);
      setReportedWater(rec.reportedWater ?? 0);
      setEvidenceUrl(rec.evidenceUrl || "");
      setFloorArea(rec.floorArea ?? 0);
      setDurationHours(rec.durationHours ?? 0);
      if (rec.spend) {
        setTicketCost(rec.spend.ticketCost ?? 0);
        setCurrency(rec.spend.currency || "USD");
        setTaxIncluded(rec.spend.taxIncluded || false);
        setSpendYear(rec.spend.spendYear ?? 2026);
      }
    }
  }, [editRecord, defaultFinancialYear]);

  // Bucket
  const [bucket, setBucket] = useState<Bucket | null>(null);
  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [tier, setTier] = useState<Tier | null>(null);

  // ─── Shared Tier 3 ──────────────────────────────
  const [ticketCost, setTicketCost] = useState(0);
  const [currency, setCurrency] = useState("USD");
  const [taxIncluded, setTaxIncluded] = useState(false);
  const [spendYear, setSpendYear] = useState(2026);

  // ─── Air Travel ─────────────────────────────────
  const [airline, setAirline] = useState("");
  const [flightId, setFlightId] = useState("");
  const [fuelVolume, setFuelVolume] = useState(0);
  const [fuelType, setFuelType] = useState<FuelType>("JET_A");
  const [safPct, setSafPct] = useState(0);
  const [hasSafEvidence, setHasSafEvidence] = useState(false);
  const [safFileName, setSafFileName] = useState("");
  const [cabinClass, setCabinClass] = useState<CabinClass>("ECONOMY");
  const [rfOverride, setRfOverride] = useState<number | undefined>(undefined);
  const [legs, setLegs] = useState<FlightLeg[]>([{ originCode: "", destCode: "" }]);

  // ─── Road & Rail ────────────────────────────────
  const [vehicleType, setVehicleType] = useState("PASSENGER_CAR");
  const [roadFuelVolume, setRoadFuelVolume] = useState(0);
  const [kWh, setKwh] = useState(0);
  const [roadFuelType, setRoadFuelType] = useState<RoadFuelType>("DIESEL");
  const [distance, setDistance] = useState(0);
  const [engineType, setEngineType] = useState<EngineType>("ICE");
  const [isRideHail, setIsRideHail] = useState(false);
  const [transportType, setTransportType] = useState("TAXI");

  // ─── Accommodation ──────────────────────────────
  const [hotelName, setHotelName] = useState("");
  const [nightsStayed, setNightsStayed] = useState(0);
  const [propertyEF, setPropertyEF] = useState(0);
  const [roomsOccupied, setRoomsOccupied] = useState(1);
  const [nights, setNights] = useState(0);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [starRating, setStarRating] = useState(4);
  const [hotelSegment, setHotelSegment] = useState<HotelSegment>("MIDSCALE");

  // ─── Event Space ────────────────────────────────
  const [eventName, setEventName] = useState("");
  const [venueName, setVenueName] = useState("");
  const [reportedCarbon, setReportedCarbon] = useState(0);
  const [reportedWater, setReportedWater] = useState(0);
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [floorArea, setFloorArea] = useState(0);
  const [durationHours, setDurationHours] = useState(1);

  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  const efOverrides = useMemo(() => {
    if (efMetadata.efSource !== "CUSTOM" && efMetadata.efValue > 0) {
      return { [efMetadata.efCategory]: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  const efCategory = useMemo((): EFCategory => {
    if (bucket === "AIR_TRAVEL") return tier === "TIER_3" ? "EEIO" : "VEHICLE_DISTANCE";
    if (bucket === "ROAD_RAIL") return tier === "TIER_3" ? "EEIO" : "VEHICLE_DISTANCE";
    if (bucket === "ACCOMMODATION") return "HOTEL_STAY";
    if (bucket === "EVENT_SPACE") return "HOTEL_STAY";
    return "HOTEL_STAY";
  }, [bucket, tier]);

  const previewInput = useMemo(() => {
    if (!bucket || !tier) return null;
    const body: any = { bucket, tier, label, financialYear, efOverrides };
    if (bucket === "AIR_TRAVEL") {
      body.airTravel = { tier, airline, flightId, cabinClass, rfOverride: rfOverride || undefined, legs: legs.filter((l) => l.originCode && l.destCode) };
      if (tier === "TIER_1") { body.airTravel.fuelVolume = n(fuelVolume); body.airTravel.fuelType = fuelType; const sv = n(safPct); body.airTravel.fossilPct = 1 - sv / 100; body.airTravel.safPct = sv / 100; }
      if (tier === "TIER_3") body.airTravel.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
    }
    if (bucket === "ROAD_RAIL") {
      body.roadRail = { tier, vehicleType, roadFuelType, engineType, transportType, isRideHail };
      if (tier === "TIER_1") { body.roadRail.fuelVolume = n(roadFuelVolume); body.roadRail.kWh = n(kWh); }
      if (tier === "TIER_2") body.roadRail.distance = n(distance);
      if (tier === "TIER_3") body.roadRail.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
    }
    if (bucket === "ACCOMMODATION") {
      body.accommodation = { tier, hotelName, country, city, starRating: n(starRating), hotelSegment };
      if (tier === "TIER_1") { body.accommodation.nightsStayed = n(nightsStayed); body.accommodation.propertySpecificEF = n(propertyEF); }
      if (tier === "TIER_2") { body.accommodation.roomsOccupied = n(roomsOccupied); body.accommodation.nights = n(nights); }
      if (tier === "TIER_3") body.accommodation.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
    }
    if (bucket === "EVENT_SPACE") {
      body.eventSpace = { tier, eventName, venueName, country, city, starRating: n(starRating) };
      if (tier === "TIER_1") { body.eventSpace.reportedCarbon = n(reportedCarbon); body.eventSpace.reportedWater = n(reportedWater); body.eventSpace.evidenceUrl = evidenceUrl; }
      if (tier === "TIER_2") { body.eventSpace.floorArea = n(floorArea); body.eventSpace.durationHours = n(durationHours); }
      if (tier === "TIER_3") body.eventSpace.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
    }
    return body;
  }, [bucket, tier, label, financialYear, efOverrides, airline, flightId, cabinClass, rfOverride, legs, fuelVolume, fuelType, safPct, ticketCost, currency, taxIncluded, spendYear, vehicleType, roadFuelVolume, kWh, roadFuelType, distance, engineType, isRideHail, transportType, hotelName, nightsStayed, propertyEF, roomsOccupied, nights, country, city, starRating, hotelSegment, eventName, venueName, reportedCarbon, reportedWater, evidenceUrl, floorArea, durationHours]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    if (step === "entry" && previewInput) {
      calculateBusinessTravel(previewInput).then((res) => {
        if (!cancelled) setPreviewResult(res);
      }).catch(() => {
        if (!cancelled) setPreviewResult(null);
      });
    } else {
      setPreviewResult(null);
    }
    return () => { cancelled = true; };
  }, [previewInput, step]);

  const addLeg = () => setLegs([...legs, { originCode: "", destCode: "" }]);
  const removeLeg = (i: number) => { if (legs.length > 1) setLegs(legs.filter((_, idx) => idx !== i)); };
  const updateLeg = (i: number, field: keyof FlightLeg, value: string) => {
    const updated = [...legs];
    (updated[i] as any)[field] = value.toUpperCase();
    setLegs(updated);
  };

  const resetForm = () => {
    setStep("bucket");
    setResult(null);
    setBucket(null);
    setLabel("");
    setFinancialYear("FY2026");
    setTier(null);
    setTicketCost(0);
    setCurrency("USD");
    setTaxIncluded(false);
    setSpendYear(2026);
    setAirline("");
    setFlightId("");
    setFuelVolume(0);
    setFuelType("JET_A");
    setSafPct(0);
    setHasSafEvidence(false);
    setSafFileName("");
    setCabinClass("ECONOMY");
    setRfOverride(undefined);
    setLegs([{ originCode: "", destCode: "" }]);
    setVehicleType("PASSENGER_CAR");
    setRoadFuelVolume(0);
    setKwh(0);
    setRoadFuelType("DIESEL");
    setDistance(0);
    setEngineType("ICE");
    setIsRideHail(false);
    setTransportType("TAXI");
    setHotelName("");
    setNightsStayed(0);
    setPropertyEF(0);
    setRoomsOccupied(1);
    setNights(0);
    setCountry("");
    setCity("");
    setStarRating(4);
    setHotelSegment("MIDSCALE");
    setEventName("");
    setVenueName("");
    setReportedCarbon(0);
    setReportedWater(0);
    setEvidenceUrl("");
    setFloorArea(0);
    setDurationHours(1);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const body: any = { ...(isEditing && editRecord?._id ? { id: editRecord._id } : {}), company, userEmail: "", financialYear, label, bucket,
        efMetadata: {
          efSource: efMetadata.efSource,
          efDatasetVersion: efMetadata.efDatasetVersion,
          efYear: efMetadata.efYear,
          efCitation: efMetadata.efCitation,
          efValue: efMetadata.efValue,
          efUnit: efMetadata.efUnit,
          efCategory: efMetadata.efCategory,
          isCustomOverride: efMetadata.isCustomOverride,
          customOverrideJustification: efMetadata.customOverrideJustification,
          noDataAvailable: efMetadata.noDataAvailable,
          highUncertainty: efMetadata.highUncertainty,
        },
        efOverrides,
      };

      if (bucket === "AIR_TRAVEL") {
        body.airTravel = { tier, legs, airline, flightId, fuelType, cabinClass, rfOverride: rfOverride || undefined };
        if (tier === "TIER_1") {
          body.airTravel.fuelVolume = n(fuelVolume);
          const safPctVal = n(safPct);
          body.airTravel.fossilPct = 1 - safPctVal / 100;
          body.airTravel.safPct = safPctVal / 100;
          body.airTravel.hasSafEvidence = hasSafEvidence;
          body.airTravel.safEvidenceUrl = hasSafEvidence ? safFileName : "";
        }
        if (tier === "TIER_3") body.airTravel.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
      }

      if (bucket === "ROAD_RAIL") {
        body.roadRail = { tier, vehicleType, roadFuelType, engineType, transportType, isRideHail };
        if (tier === "TIER_1") { body.roadRail.fuelVolume = n(roadFuelVolume); body.roadRail.kWh = n(kWh); }
        if (tier === "TIER_2") body.roadRail.distance = n(distance);
        if (tier === "TIER_3") body.roadRail.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
      }

      if (bucket === "ACCOMMODATION") {
        body.accommodation = { tier, hotelName, country, city, starRating: n(starRating), hotelSegment };
        if (tier === "TIER_1") { body.accommodation.nightsStayed = n(nightsStayed); body.accommodation.propertySpecificEF = n(propertyEF); }
        if (tier === "TIER_2") { body.accommodation.roomsOccupied = n(roomsOccupied); body.accommodation.nights = n(nights); }
        if (tier === "TIER_3") body.accommodation.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
      }

      if (bucket === "EVENT_SPACE") {
        body.eventSpace = { tier, eventName, venueName, country, city, starRating: n(starRating) };
        if (tier === "TIER_1") { body.eventSpace.reportedCarbon = n(reportedCarbon); body.eventSpace.reportedWater = n(reportedWater); body.eventSpace.evidenceUrl = evidenceUrl; }
        if (tier === "TIER_2") { body.eventSpace.floorArea = n(floorArea); body.eventSpace.durationHours = n(durationHours); }
        if (tier === "TIER_3") body.eventSpace.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
      }

      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/business-travel?${params}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) {
        setResult(data.calculation);
        setStep("result");
      } else {
        alert(data.message || "Failed to save");
      }
    } catch (err) {
      alert("Save failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const body: any = { ...(isEditing && editRecord?._id ? { id: editRecord._id } : {}), company, userEmail: "", financialYear, label, bucket,
        efMetadata: {
          efSource: efMetadata.efSource,
          efDatasetVersion: efMetadata.efDatasetVersion,
          efYear: efMetadata.efYear,
          efCitation: efMetadata.efCitation,
          efValue: efMetadata.efValue,
          efUnit: efMetadata.efUnit,
          efCategory: efMetadata.efCategory,
          isCustomOverride: efMetadata.isCustomOverride,
          customOverrideJustification: efMetadata.customOverrideJustification,
          noDataAvailable: efMetadata.noDataAvailable,
          highUncertainty: efMetadata.highUncertainty,
        },
        efOverrides,
        isDraft: true,
      };

      if (bucket === "AIR_TRAVEL") {
        body.airTravel = { tier, legs, airline, flightId, fuelType, cabinClass, rfOverride: rfOverride || undefined };
        if (tier === "TIER_1") {
          body.airTravel.fuelVolume = n(fuelVolume);
          const safPctVal = n(safPct);
          body.airTravel.fossilPct = 1 - safPctVal / 100;
          body.airTravel.safPct = safPctVal / 100;
          body.airTravel.hasSafEvidence = hasSafEvidence;
          body.airTravel.safEvidenceUrl = hasSafEvidence ? safFileName : "";
        }
        if (tier === "TIER_3") body.airTravel.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
      }

      if (bucket === "ROAD_RAIL") {
        body.roadRail = { tier, vehicleType, roadFuelType, engineType, transportType, isRideHail };
        if (tier === "TIER_1") { body.roadRail.fuelVolume = n(roadFuelVolume); body.roadRail.kWh = n(kWh); }
        if (tier === "TIER_2") body.roadRail.distance = n(distance);
        if (tier === "TIER_3") body.roadRail.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
      }

      if (bucket === "ACCOMMODATION") {
        body.accommodation = { tier, hotelName, country, city, starRating: n(starRating), hotelSegment };
        if (tier === "TIER_1") { body.accommodation.nightsStayed = n(nightsStayed); body.accommodation.propertySpecificEF = n(propertyEF); }
        if (tier === "TIER_2") { body.accommodation.roomsOccupied = n(roomsOccupied); body.accommodation.nights = n(nights); }
        if (tier === "TIER_3") body.accommodation.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
      }

      if (bucket === "EVENT_SPACE") {
        body.eventSpace = { tier, eventName, venueName, country, city, starRating: n(starRating) };
        if (tier === "TIER_1") { body.eventSpace.reportedCarbon = n(reportedCarbon); body.eventSpace.reportedWater = n(reportedWater); body.eventSpace.evidenceUrl = evidenceUrl; }
        if (tier === "TIER_2") { body.eventSpace.floorArea = n(floorArea); body.eventSpace.durationHours = n(durationHours); }
        if (tier === "TIER_3") body.eventSpace.spend = { ticketCost: n(ticketCost), currency, taxIncluded, spendYear: n(spendYear) };
      }

      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/business-travel?${params}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) {
        if (data.draftId) setDraftId(data.draftId);
        onComplete();
      } else {
        alert("Save draft failed: " + (data.message || "Unknown error"));
      }
    } catch (err) {
      alert("Save draft failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  // ─── Shared sub-renderers ───────────────────────
  const renderSpendFields = () => (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
      <h3 className="mb-3 text-sm font-semibold text-gray-600">Spend Details</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-gray-500">Ticket / Rental Cost ($)</label>
          <input type="number" value={ticketCost} onChange={(e) => setTicketCost(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">Currency</label>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">{CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">Spend Year</label>
          <select value={spendYear} onChange={(e) => setSpendYear(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
            {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={taxIncluded} onChange={(e) => setTaxIncluded(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
            <span className="text-xs text-gray-600">Tax included</span>
          </label>
        </div>
      </div>
    </div>
  );

  // ══════════════ Step 1 — Bucket ══════════════════
  if (step === "bucket") {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Business Travel — Select Category</h2>
          <p className="mb-4 text-sm text-gray-500">Choose the travel or event category for Scope 3, Category 6 reporting.</p>

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label</label>
              <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Q4 APAC flights" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
              <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                <option>FY2026</option><option>FY2025</option><option>FY2027</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BUCKETS.map((b) => (
              <button key={b.value} onClick={() => { setBucket(b.value); setStep("tier"); }}
                className={`rounded-xl border-2 p-4 text-left transition ${
                  bucket === b.value
                    ? "border-[#007a5a] bg-green-50"
                    : "border-gray-200 hover:border-[#007a5a] hover:bg-green-100"
                }`}>
                <span className="text-2xl">{b.icon}</span>
                <span className="ml-2 block font-medium text-[#0f2f4a]">{b.label}</span>
                <span className="text-sm text-gray-500">{b.desc}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 flex justify-between">
            <button onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════ Step 2 — Tier ════════════════════
  if (step === "tier") {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Select Calculation Tier</h2>
          <p className="mb-4 text-sm text-gray-500">Choose the data quality tier for this {BUCKETS.find((b) => b.value === bucket)?.label} entry.</p>
          <div className="space-y-3">
            {TIER_OPTIONS.map((t) => (
              <button key={t.value} onClick={() => { setTier(t.value); setStep("entry"); }}
                className={`w-full rounded-xl border-2 p-4 text-left transition ${
                  tier === t.value
                    ? "border-[#007a5a] bg-green-50"
                    : "border-gray-200 hover:border-[#007a5a] hover:bg-green-100"
                }`}>
                <span className="block font-medium text-[#0f2f4a]">{t.label}</span>
                <span className="text-sm text-gray-500">{t.desc}</span>
              </button>
            ))}
          </div>
          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep("bucket")} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════ Step 3 — Entry ═══════════════════
  if (step === "entry") {
    const totalCO2e = previewResult?.totalScope3CO2e ?? 0;
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
        <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
          <button onClick={() => setStep("tier")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back to tier selection</button>
        {/* ─── AIR TRAVEL ─── */}
        {bucket === "AIR_TRAVEL" && (
          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">Air Travel — {tier === "TIER_1" ? "Actual Fuel Use" : tier === "TIER_2" ? "Distance & Routing" : "Spend-Based"}</h2>

            {/* Airline + Flight ID (all tiers) */}
            <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Airline / Carrier</label>
                <input type="text" value={airline} onChange={(e) => setAirline(e.target.value)} placeholder="e.g. Delta" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Flight ID</label>
                <input type="text" value={flightId} onChange={(e) => setFlightId(e.target.value)} placeholder="e.g. DL123" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
              </div>
            </div>

            {tier === "TIER_1" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Fuel Volume (litres)</label>
                    <input type="number" value={fuelVolume} onChange={(e) => setFuelVolume(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Fuel Type</label>
                    <select value={fuelType} onChange={(e) => setFuelType(e.target.value as FuelType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {FUEL_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Fossil EF (kg CO₂e / litre)</label>
                    <input type="number" step="0.001" value={3.15} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-400 bg-gray-50" disabled />
                  </div>
                </div>

                {/* SAF Section */}
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                  <label className="flex items-center gap-3">
                    <input type="checkbox" checked={hasSafEvidence} onChange={(e) => setHasSafEvidence(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                    <span className="text-sm font-medium text-gray-700">Is there any SAF Fuel Used?</span>
                  </label>
                  {hasSafEvidence && (
                    <div className="mt-3">
                      <div className="mb-3">
                        <label className="mb-1 block text-xs text-gray-500">SAF Blend %</label>
                        <input type="number" min="0" max="100" value={safPct} onChange={(e) => setSafPct(n(e.target.value))} placeholder="e.g. 5" className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600" />
                      </div>
                      {safPct > 0 && (
                        <div>
                          <label className="mb-1 block text-xs text-gray-500">Upload SAF Certificate / TMC Audit Report (mandatory)</label>
                          <input type="file" accept=".pdf,.jpg,.png" onChange={(e) => setSafFileName(e.target.files?.[0]?.name || "")} className="w-full text-sm text-gray-500 file:mr-3 file:rounded file:border-0 file:bg-[#007a5a] file:px-3 file:py-1 file:text-xs file:text-white" />
                          {safFileName && <p className="mt-1 text-xs text-green-600">{safFileName}</p>}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tier === "TIER_2" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Cabin Class</label>
                    <select value={cabinClass} onChange={(e) => setCabinClass(e.target.value as CabinClass)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {CABIN_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">RF Multiplier (default 1.9)</label>
                    <input type="number" step="0.1" value={rfOverride ?? ""} onChange={(e) => setRfOverride(e.target.value ? n(e.target.value) : undefined)} placeholder="Leave empty for 1.9" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-600">Flight Legs</h3>
                  <button onClick={addLeg} className="rounded-lg bg-[#007a5a] px-3 py-1 text-xs text-white hover:bg-[#00694e]">+ Add Connection</button>
                </div>

                {legs.map((leg, i) => (
                  <div key={i} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-gray-500">Leg {i + 1}</span>
                      {legs.length > 1 && <button onClick={() => removeLeg(i)} className="text-xs text-red-500 hover:text-red-700">Remove</button>}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Origin (IATA code)</label>
                        <input type="text" maxLength={4} value={leg.originCode} onChange={(e) => updateLeg(i, "originCode", e.target.value)} placeholder="JFK" className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm uppercase text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Destination (IATA code)</label>
                        <input type="text" maxLength={4} value={leg.destCode} onChange={(e) => updateLeg(i, "destCode", e.target.value)} placeholder="LHR" className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm uppercase text-gray-600" />
                      </div>
                    </div>
                  </div>
                ))}
                <p className="text-xs text-gray-400">Great Circle Distance + 9% Routing Uplift applied automatically.</p>
              </div>
            )}

            {tier === "TIER_3" && renderSpendFields()}

            <div className="mt-4">
              <EmissionFactorBlock category={efCategory} value={efMetadata} onChange={setEfMetadata} />
            </div>
            <div className="mt-4">
              <DataExceptions value={efMetadata} onChange={setEfMetadata} />
            </div>


          </div>
        )}

        {/* ─── ROAD & RAIL ─── */}
        {bucket === "ROAD_RAIL" && (
          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">Road & Rail — {tier === "TIER_1" ? "Actual Fuel / Energy Use" : tier === "TIER_2" ? "Distance-Based" : "Spend-Based"}</h2>

            <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Vehicle Type</label>
                <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                  {VEHICLE_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
                </select>
              </div>
              {tier === "TIER_3" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Transport Type</label>
                  <select value={transportType} onChange={(e) => setTransportType(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    <option value="TAXI">Taxi</option>
                    <option value="RAIL">Rail</option>
                    <option value="CAR_RENTAL">Car Rental</option>
                  </select>
                </div>
              )}
            </div>

            {tier === "TIER_1" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Fuel Type</label>
                  <select value={roadFuelType} onChange={(e) => setRoadFuelType(e.target.value as RoadFuelType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    {ROAD_FUEL_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Fuel Volume (litres)</label>
                  <input type="number" value={roadFuelVolume} onChange={(e) => setRoadFuelVolume(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">kWh (EVs only)</label>
                  <input type="number" value={kWh} onChange={(e) => setKwh(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
              </div>
            )}

            {tier === "TIER_2" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Distance (km)</label>
                    <input type="number" value={distance} onChange={(e) => setDistance(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Engine Type</label>
                    <select value={engineType} onChange={(e) => setEngineType(e.target.value as EngineType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {ENGINE_OPTIONS.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
                  <input type="checkbox" checked={isRideHail} onChange={(e) => setIsRideHail(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                  <span className="text-sm text-gray-700">Was this a Taxi or Ride-Hail service? (<strong>45% deadhead multiplier</strong>)</span>
                </label>
              </div>
            )}

            {tier === "TIER_3" && renderSpendFields()}

            <div className="mt-4">
              <EmissionFactorBlock category={efCategory} value={efMetadata} onChange={setEfMetadata} />
            </div>
            <div className="mt-4">
              <DataExceptions value={efMetadata} onChange={setEfMetadata} />
            </div>


          </div>
        )}

        {/* ─── ACCOMMODATION ─── */}
        {bucket === "ACCOMMODATION" && (
          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">Accommodation — {tier === "TIER_1" ? "Property-Specific" : tier === "TIER_2" ? "CHSB Benchmark" : "Spend-Based"}</h2>

            {tier === "TIER_1" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Hotel Name</label>
                  <input type="text" value={hotelName} onChange={(e) => setHotelName(e.target.value)} placeholder="e.g. Marriott Downtown" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Nights Stayed</label>
                  <input type="number" value={nightsStayed} onChange={(e) => setNightsStayed(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Property EF (tCO₂e / night)</label>
                  <input type="number" step="0.001" value={propertyEF} onChange={(e) => setPropertyEF(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
              </div>
            )}

            {tier === "TIER_2" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Country</label>
                    <select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      <option value="">Select...</option>
                      {COUNTRY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Market Area / City</label>
                    <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. London" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Star Rating</label>
                    <select value={starRating} onChange={(e) => setStarRating(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      <option value={3}>3 Star</option>
                      <option value={4}>4 Star</option>
                      <option value={5}>5 Star</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Hotel Segment</label>
                    <select value={hotelSegment} onChange={(e) => setHotelSegment(e.target.value as HotelSegment)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {SEGMENT_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Rooms Occupied</label>
                    <input type="number" value={roomsOccupied} onChange={(e) => setRoomsOccupied(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Nights</label>
                    <input type="number" value={nights} onChange={(e) => setNights(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
                <p className="text-xs text-gray-400">CHSB 2026 database: falls back to Country average if City missing, All-Hotels median if Star Rating missing.</p>
              </div>
            )}

            {tier === "TIER_3" && renderSpendFields()}

            <div className="mt-4">
              <EmissionFactorBlock category={efCategory} value={efMetadata} onChange={setEfMetadata} />
            </div>
            <div className="mt-4">
              <DataExceptions value={efMetadata} onChange={setEfMetadata} />
            </div>


          </div>
        )}

        {/* ─── EVENT & MEETING SPACES ─── */}
        {bucket === "EVENT_SPACE" && (
          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">Event & Meeting Spaces — {tier === "TIER_1" ? "Property-Specific" : tier === "TIER_2" ? "CHSB Benchmark" : "Spend-Based"}</h2>

            {tier === "TIER_1" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Event Name</label>
                    <input type="text" value={eventName} onChange={(e) => setEventName(e.target.value)} placeholder="e.g. Annual Summit" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Venue Name</label>
                    <input type="text" value={venueName} onChange={(e) => setVenueName(e.target.value)} placeholder="e.g. ExCel London" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Reported Carbon (tCO₂e)</label>
                    <input type="number" step="0.01" value={reportedCarbon} onChange={(e) => setReportedCarbon(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Reported Water (m³)</label>
                    <input type="number" step="0.01" value={reportedWater} onChange={(e) => setReportedWater(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Evidence URL</label>
                    <input type="text" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="Link to post-event report" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
              </div>
            )}

            {tier === "TIER_2" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Floor Area (m²)</label>
                    <input type="number" value={floorArea} onChange={(e) => setFloorArea(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Duration (hours)</label>
                    <input type="number" value={durationHours} onChange={(e) => setDurationHours(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Country</label>
                    <select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      <option value="">Select...</option>
                      {COUNTRY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">City</label>
                    <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. New York" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Hotel Star Rating (proxy)</label>
                  <select value={starRating} onChange={(e) => setStarRating(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    <option value={3}>3 Star</option>
                    <option value={4}>4 Star</option>
                    <option value={5}>5 Star</option>
                  </select>
                </div>
              </div>
            )}

            {tier === "TIER_3" && renderSpendFields()}

            <div className="mt-4">
              <EmissionFactorBlock category={efCategory} value={efMetadata} onChange={setEfMetadata} />
            </div>
            <div className="mt-4">
              <DataExceptions value={efMetadata} onChange={setEfMetadata} />
            </div>


          </div>
        )}
      </div>

      {/* -------- Pinned bottom: preview + footer -------- */}
      <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
        <LiveCalcPreview
          compact
          efMetadata={efMetadata}
          inputs={(() => {
            const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
            if (bucket === "AIR_TRAVEL") {
              if (tier === "TIER_1") { if (fuelVolume) map.vol = { label: "Fuel Volume", value: fuelVolume, unit: "L" }; if (safPct > 0) map.saf = { label: "SAF %", value: safPct, unit: "%" }; }
              if (tier === "TIER_2") { map.legs = { label: "Legs", value: legs.filter(l => l.originCode && l.destCode).length }; map.cabin = { label: "Cabin", value: cabinClass }; }
              if (tier === "TIER_3" && ticketCost) map.spend = { label: "Spend", value: ticketCost, unit: "USD" };
            }
            if (bucket === "ROAD_RAIL") {
              if (tier === "TIER_1") { if (roadFuelVolume) map.fuel = { label: "Fuel Volume", value: roadFuelVolume, unit: "L" }; if (kWh) map.kwh = { label: "kWh", value: kWh }; }
              if (tier === "TIER_2" && distance) map.dist = { label: "Distance", value: distance, unit: "km" };
              if (tier === "TIER_3" && ticketCost) map.spend = { label: "Spend", value: ticketCost, unit: "USD" };
            }
            if (bucket === "ACCOMMODATION") {
              if (tier === "TIER_1") { if (nightsStayed) map.nights = { label: "Nights", value: nightsStayed }; if (propertyEF) map.ef = { label: "Property EF", value: propertyEF, unit: "tCO₂e/night" }; }
              if (tier === "TIER_2") { if (roomsOccupied) map.rooms = { label: "Rooms", value: roomsOccupied }; if (nights) map.nights = { label: "Nights", value: nights }; }
              if (tier === "TIER_3" && ticketCost) map.spend = { label: "Spend", value: ticketCost, unit: "USD" };
            }
            if (bucket === "EVENT_SPACE") {
              if (tier === "TIER_1" && reportedCarbon) map.carbon = { label: "Reported Carbon", value: reportedCarbon, unit: "tCO₂e" };
              if (tier === "TIER_2") { if (floorArea) map.area = { label: "Floor Area", value: floorArea, unit: "m²" }; if (durationHours) map.hours = { label: "Duration", value: durationHours, unit: "hrs" }; }
              if (tier === "TIER_3" && ticketCost) map.spend = { label: "Spend", value: ticketCost, unit: "USD" };
            }
            if (efMetadata.efValue > 0) map.ef = { label: "EF", value: efMetadata.efValue, unit: efMetadata.efUnit || "" };
            return map;
          })()}
          formula={`${BUCKETS.find(b => b.value === bucket)?.label || bucket} ${tier?.replace("_", " ")} = ${totalCO2e.toFixed(4)} tCO₂e`}
          result={totalCO2e}
        />

        <GatewayFooter
          onCancel={onCancel}
          onSaveDraft={handleSaveDraft}
          onSave={handleSave}
          saving={saving}
        />
      </div>
    </div>
    );
  }

  // ══════════════ Step 4 — Results ═════════════════
  if (step === "result" && result) {
    const r = result;
    const bucketLabel = BUCKETS.find((b) => b.value === r.bucket)?.label || r.bucket;

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <h2 className="mb-1 text-sm font-semibold text-gray-500 uppercase tracking-wide">Widget A — {bucketLabel} Footprint</h2>
          <div className="mb-4 rounded-lg bg-[#0f2f4a] p-4 text-white">
            <span className="text-3xl font-bold">{r.totalScope3CO2e.toFixed(4)}</span>
            <span className="ml-2 text-sm text-gray-300">tCO₂e — Total Scope 3.6</span>
          </div>

          {r.tier === "TIER_1" && <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">Tier 1 — Actual Data</span>}
          {r.tier === "TIER_2" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2 — Distance / Benchmark</span>}
          {r.tier === "TIER_3" && <span className="inline-block rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">Tier 3 — Spend-Based (High Uncertainty)</span>}
        </div>

        {r.airTravelResult && (
          <>
            {r.airTravelResult.totalDistanceKm > 0 && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Routing Details</h3>
                <div className="mt-3 grid grid-cols-3 gap-4">
                  <div className="rounded-lg bg-white p-3 text-center">
                    <p className="text-xs text-gray-500">Adjusted Distance</p>
                    <p className="text-lg font-bold text-[#0f2f4a]">{r.airTravelResult.totalDistanceKm.toFixed(1)} km</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 text-center">
                    <p className="text-xs text-gray-500">Haul Class</p>
                    <p className="text-lg font-bold text-[#0f2f4a]">{r.airTravelResult.haulClass || "—"}</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 text-center">
                    <p className="text-xs text-gray-500">Cabin Class</p>
                    <p className="text-lg font-bold text-[#0f2f4a]">{r.airTravelResult.cabinClass || "—"}</p>
                  </div>
                </div>
              </div>
            )}
            {r.airTravelResult.biogenicCO2e > 0 && (
              <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
                <p className="text-sm text-yellow-700">⚠ Biogenic Memo: <strong>{r.airTravelResult.biogenicCO2e.toFixed(4)} tCO₂e</strong> from SAF routed to outside-of-scopes table.</p>
              </div>
            )}
          </>
        )}

        {r.roadRailResult && r.roadRailResult.assessedDistance > 0 && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Distance Details</h3>
            <div className="mt-3 rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Assessed Distance</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.roadRailResult.assessedDistance.toFixed(1)} km</p>
            </div>
          </div>
        )}

        {r.accommodationResult && (
          <div className="rounded-xl border border-purple-200 bg-purple-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">CHSB Lookup</h3>
            <p className="mt-2 text-sm text-gray-600">
              {r.accommodationResult.chsbMatched ? "✅ CHSB match found" : "⚠ Using global default"}
              <span className="ml-2 text-xs text-gray-400">({r.accommodationResult.metadata?.fallbackReason || "—"})</span>
            </p>
          </div>
        )}

        {r.eventSpaceResult && (
          <>
            <div className="rounded-xl border border-purple-200 bg-purple-50 p-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">CHSB Lookup</h3>
              <p className="mt-2 text-sm text-gray-600">
                {r.eventSpaceResult.chsbMatched ? "✅ CHSB match found" : "⚠ Using global default"}
                <span className="ml-2 text-xs text-gray-400">({r.eventSpaceResult.metadata?.fallbackReason || "—"})</span>
              </p>
            </div>
            {r.eventSpaceResult.waterFootprint > 0 && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="text-sm text-blue-700">Water Footprint: <strong>{r.eventSpaceResult.waterFootprint.toFixed(4)} m³</strong></p>
              </div>
            )}
            {r.eventSpaceResult.waterDataUnavailable && (
              <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
                <p className="text-sm text-yellow-700">⚠ Water footprint: Data Unavailable — financial databases only track carbon.</p>
              </div>
            )}
          </>
        )}

        <div className="flex gap-3">
          <button onClick={resetForm} className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]">Add Another</button>
          <button onClick={onComplete} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  return null;
}
