export async function getEquipment(company?: string, isDraft?: boolean) {
  const params = new URLSearchParams();
  if (company) params.set("company", company);
  if (isDraft !== undefined) params.set("isDraft", String(isDraft));
  const qs = params.toString();
  const res = await fetch(`/api/equipment${qs ? `?${qs}` : ""}`);

  if (!res.ok) {
    throw new Error("Failed to fetch equipment");
  }

  return res.json();
}

export async function createEquipment(data: any) {
  const res = await fetch("/api/equipment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error("Failed to create equipment");
  }

  return res.json();
}

export async function updateEquipment(id: string, data: any) {
  const res = await fetch(`/api/equipment/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error("Failed to update equipment");
  }

  return res.json();
}

export async function deleteEquipment(id: string) {
  const res = await fetch(`/api/equipment/${id}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    throw new Error("Failed to delete equipment");
  }

  return res.json();
}