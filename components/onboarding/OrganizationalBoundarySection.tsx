"use client";

import { MapPin } from "lucide-react";

type Facility = {
  name: string;
  location: string;
  type: string;
};

type Props = {
  facilities: Facility[];
  setFacilities: React.Dispatch<React.SetStateAction<Facility[]>>;
};

export default function OrganizationalBoundarySection({
  facilities,
  setFacilities,
}: Props) {
  const addFacility = () => {
    setFacilities([
      ...facilities,
      {
        name: "",
        location: "",
        type: "Warehouse",
      },
    ]);
  };

  const updateFacility = (
    index: number,
    field: keyof Facility,
    value: string
  ) => {
    const updated = facilities.map((facility, i) =>
      i === index ? { ...facility, [field]: value } : facility
    );

    setFacilities(updated);
  };

  const removeFacility = (index: number) => {
    setFacilities(facilities.filter((_, i) => i !== index));
  };

  return (
    <section>
      <div className="flex items-center gap-3 mb-5">
        <div className="w-8 h-8 rounded-md bg-[#1B3A52] text-white flex items-center justify-center">
          <MapPin size={15} />
        </div>

        <div>
          <h3 className="text-[18px] font-semibold">
            Organizational Boundary
          </h3>
          <p className="text-[14px] text-gray-500">
            Define facilities, sites, and business units
          </p>
        </div>
      </div>

      <div className="flex justify-between items-center mb-3">
        <div>
          <p className="text-[13px] font-semibold">
            Facilities, Sites & Business Units
          </p>
          <p className="text-[13px] text-gray-500 mt-1">
            Add all locations within your organizational boundary
          </p>
        </div>

        <button
          type="button"
          onClick={addFacility}
          className="bg-[#4A7C59] text-white px-4 py-2 rounded-md text-[12.5px] font-semibold"
        >
          Add Facility
        </button>
      </div>

      {facilities.length === 0 ? (
        <div className="border border-dashed rounded-xl min-h-[220px] flex flex-col items-center justify-center text-center bg-[#fafafa]">
          <div className="w-16 h-17 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 mb-3">
            <MapPin size={36} />
          </div>

          <p className="text-[14px] font-semibold py-1">
            No facilities added yet
          </p>

          <p className="text-[13px] text-gray-500 mt-1">
            Click “Add Facility” to define your organizational boundary
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {facilities.map((facility, index) => (
            <div key={index} className="border rounded-xl bg-[#fafafa] p-10">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-[#1B3A52] mb-2">
                    Facility Name
                  </label>
                  <input
                    className="input"
                    placeholder="Head Office"
                    value={facility.name}
                    onChange={(e) =>
                      updateFacility(index, "name", e.target.value)
                    }
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#1B3A52] mb-2">
                    Location
                  </label>
                  <input
                    className="input"
                    placeholder="Melbourne, VIC"
                    value={facility.location}
                    onChange={(e) =>
                      updateFacility(index, "location", e.target.value)
                    }
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#1B3A52] mb-2">
                    Type
                  </label>
                  <select
                    className="input"
                    value={facility.type}
                    onChange={(e) =>
                      updateFacility(index, "type", e.target.value)
                    }
                  >
                    <option>Office</option>
                    <option>Warehouse</option>
                    <option>Manufacturing</option>
                    <option>Retail</option>
                    <option>Data Center</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => removeFacility(index)}
                className="text-red-600 text-[13px] font-semibold mt-5"
              >
                Remove Facility
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}