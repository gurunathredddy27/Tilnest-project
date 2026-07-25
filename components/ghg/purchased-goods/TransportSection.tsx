type Props = {
  incoterm: string;
  setIncoterm: (value: string) => void;
  showTransport: boolean;
  originAddress: string;
  setOriginAddress: (value: string) => void;
  destinationAddress: string;
  setDestinationAddress: (value: string) => void;
  shipmentWeight: string;
  setShipmentWeight: (value: string) => void;
  transportMode: string;
  setTransportMode: (value: string) => void;
  transportDistanceKm: string;
  setTransportDistanceKm: (value: string) => void;
};

export default function TransportSection({
  incoterm,
  setIncoterm,
  showTransport,
  originAddress,
  setOriginAddress,
  destinationAddress,
  setDestinationAddress,
  shipmentWeight,
  setShipmentWeight,
  transportMode,
  setTransportMode,
  transportDistanceKm,
  setTransportDistanceKm,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Transport & Incoterms
      </h3>

      <div className="mb-4">
        <label className="mb-1 block text-xs font-medium text-gray-600">Delivery Terms</label>
        <select
          value={incoterm}
          onChange={(e) => setIncoterm(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
        >
          <option value="">Select Delivery Terms</option>
          <option value="DDP">DDP (Delivered Duty Paid)</option>
          <option value="EXW">EXW (Ex Works)</option>
          <option value="FOB">FOB (Free on Board)</option>
          <option value="OTHER">Other / Not Applicable</option>
        </select>
      </div>

      {showTransport && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Origin Address</label>
            <input
              value={originAddress}
              onChange={(e) => setOriginAddress(e.target.value)}
              placeholder="e.g. Shanghai, China"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Destination Address</label>
            <input
              value={destinationAddress}
              onChange={(e) => setDestinationAddress(e.target.value)}
              placeholder="e.g. Los Angeles, USA"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Total Shipment Weight (kg)</label>
            <input
              value={shipmentWeight}
              onChange={(e) => setShipmentWeight(e.target.value)}
              placeholder="e.g. 5000"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Distance (km)</label>
            <input
              value={transportDistanceKm}
              onChange={(e) => setTransportDistanceKm(e.target.value)}
              placeholder="e.g. 10000"
              type="number"
              min="0"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Transport Mode</label>
            <select
              value={transportMode}
              onChange={(e) => setTransportMode(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
            >
              <option value="">Select mode</option>
              <option value="ROAD">Road</option>
              <option value="SEA">Sea</option>
              <option value="AIR">Air</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
