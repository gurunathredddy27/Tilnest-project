import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q");
    const lat = searchParams.get("lat");
    const lon = searchParams.get("lon");

    if (q) {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`,
        { headers: { "User-Agent": "Tilnest/1.0", "Accept-Language": "en" } }
      );
      const data = await res.json();
      const results = (data as any[]).map((r) => {
        const name = r.name || "";
        const addr = r.address || {};
        const parts: string[] = [];
        if (name) parts.push(name);
        if (addr.city && addr.city !== name) parts.push(addr.city);
        if (addr.state && addr.state !== name && addr.state !== addr.city) parts.push(addr.state);
        if (addr.country && addr.country !== name) parts.push(addr.country);
        return {
          displayName: parts.length > 1 ? parts.join(", ") : r.display_name,
          latitude: parseFloat(r.lat),
          longitude: parseFloat(r.lon),
          type: r.type,
          category: r.category,
        };
      });
      return NextResponse.json({ success: true, results });
    }

    if (lat && lon) {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
        { headers: { "User-Agent": "Tilnest/1.0", "Accept-Language": "en" } }
      );
      const data = await res.json();
      const addr = data.address || {};
      const name = data.name || "";
      const parts: string[] = [];
      if (name) parts.push(name);
      if (addr.city && addr.city !== name) parts.push(addr.city);
      if (addr.state && addr.state !== name && addr.state !== addr.city) parts.push(addr.state);
      if (addr.country && addr.country !== name) parts.push(addr.country);
      return NextResponse.json({
        success: true,
        displayName: parts.length > 1 ? parts.join(", ") : (data.display_name || ""),
      });
    }

    return NextResponse.json(
      { success: false, message: "Missing q or lat/lon" },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Geocode search failed" },
      { status: 500 }
    );
  }
}
