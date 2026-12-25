const WEATHER_API_KEY = import.meta.env.VITE_WEATHER_API_KEY;
const BASE_URL = 'https://api.weatherapi.com/v1';

export interface WeatherData {
  temperature: number;
  rainfall: number;
  humidity: number;
  condition: string;
}

const DEFAULT_WEATHER_DATA: WeatherData = {
  temperature: 26,
  rainfall: 0,
  humidity: 60,
  condition: 'Ensoleillé',
};

export const getWeatherData = async (location: string): Promise<WeatherData> => {
  if (!WEATHER_API_KEY || !location) {
    return DEFAULT_WEATHER_DATA;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const params = new URLSearchParams({ key: WEATHER_API_KEY, q: location });
    const response = await fetch(`${BASE_URL}/current.json?${params.toString()}`, {
      signal: controller.signal,
    });

    if (!response.ok) {
      return DEFAULT_WEATHER_DATA;
    }

    const data = await response.json();
    if (!data?.current) {
      return DEFAULT_WEATHER_DATA;
    }

    return {
      temperature: data.current.temp_c,
      rainfall: data.current.precip_mm,
      humidity: data.current.humidity,
      condition: data.current.condition?.text || 'Ensoleillé',
    };
  } catch {
    return DEFAULT_WEATHER_DATA;
  } finally {
    clearTimeout(timer);
  }
};
