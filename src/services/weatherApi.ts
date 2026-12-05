import axios, { AxiosError } from 'axios';

const WEATHER_API_KEY = import.meta.env.VITE_WEATHER_API_KEY;
const BASE_URL = 'https://api.weatherapi.com/v1';

export interface WeatherData {
  temperature: number;
  rainfall: number;
  humidity: number;
  condition: string;
}

const DEFAULT_WEATHER_DATA: WeatherData = {
  temperature: 20,
  rainfall: 0,
  humidity: 50,
  condition: 'Unknown',
};

export const getWeatherData = async (location: string): Promise<WeatherData> => {
  try {
    if (!WEATHER_API_KEY) {
      console.warn('Weather API key is not configured, using default weather data');
      return DEFAULT_WEATHER_DATA;
    }

    if (!location) {
      console.warn('Location parameter is required, using default weather data');
      return DEFAULT_WEATHER_DATA;
    }

    const response = await axios.get(`${BASE_URL}/current.json`, {
      params: {
        key: WEATHER_API_KEY,
        q: location,
      },
    });

    if (!response.data?.current) {
      console.warn('Invalid response format from weather API, using default weather data');
      return DEFAULT_WEATHER_DATA;
    }

    return {
      temperature: response.data.current.temp_c,
      rainfall: response.data.current.precip_mm,
      humidity: response.data.current.humidity,
      condition: response.data.current.condition.text,
    };
  } catch (error) {
    if (error instanceof AxiosError) {
      const errorMessage = error.response?.status === 401 ? 'Invalid Weather API key' :
                          error.response?.status === 403 ? 'Weather API access forbidden' :
                          error.response?.status === 429 ? 'Weather API rate limit exceeded' :
                          !error.response ? 'Network error - unable to reach weather service' :
                          `Weather API error: ${error.response.data?.error?.message || error.message}`;
      
      console.warn(errorMessage);
    } else {
      console.warn('Unexpected error fetching weather data:', error);
    }
    
    return DEFAULT_WEATHER_DATA;
  }
};