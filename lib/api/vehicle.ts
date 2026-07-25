export async function getVehicles(company?: string, isDraft?: boolean) {
  const params = new URLSearchParams();
  if (company) params.set("company", company);
  if (isDraft !== undefined) params.set("isDraft", String(isDraft));
  const qs = params.toString();
  const res = await fetch(`/api/vehicle${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch vehicles");
  }

  return res.json();
}

export async function createVehicle(data: any) {
  const res = await fetch("/api/vehicle", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error("Failed to create vehicle");
  }

  return res.json();
}

export async function updateVehicle(id: string, data: any) {
  const res = await fetch(`/api/vehicle/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error("Failed to update vehicle");
  }

  return res.json();
}

export async function deleteVehicle(id: string) {
  const res = await fetch(`/api/vehicle/${id}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    throw new Error("Failed to delete vehicle");
  }

  return res.json();
}