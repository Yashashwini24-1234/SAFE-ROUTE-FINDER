/**
 * Geocoding Service for Safe Route Finder
 * Uses Nominatim (OpenStreetMap) for free address-to-coordinate conversion.
 */

export interface GeocodingResult {
  lat: number;
  lon: number;
  display_name: string;
}

export const geocodeAddress = async (address: string): Promise<GeocodingResult | null> => {
  if (!address.trim()) return null;
  
  // For demo/hackathon purposes, handle "Siddipet" specifically
  if (address.toLowerCase().includes("siddipet")) {
    return { lat: 18.1018, lon: 78.8520, display_name: "Siddipet District, Telangana, India" };
  }

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`);
    const data = await response.json();
    
    if (data && data.length > 0) {
      console.log(`Geocoding result for ${address}:`, { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) });
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon),
        display_name: data[0].display_name
      };
    }
    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
};
