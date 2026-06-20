export type WeatherCondition = "sunny" | "rainy" | "stormy" | "snowy" | "night" | "cloudy";

export interface WeatherData {
  city: string;
  condition: WeatherCondition;
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  description: string;
  recommendations: string[];
  forecast7Days: Array<{
    day: string;
    tempMax: number;
    tempMin: number;
    condition: WeatherCondition;
  }>;
}

const RECOMMENDATIONS_MAP: Record<WeatherCondition, string[]> = {
  sunny: [
    "Excelente dia para atividades ao ar livre e exercícios físicos.",
    "Lembre-se de beber bastante água e usar protetor solar.",
    "Ótimo momento para otimizar sistemas fotovoltaicos caso possua.",
  ],
  rainy: [
    "Recomenda-se levar um guarda-chuva ao sair.",
    "Trânsito pode estar mais lento, planeje seus trajetos com antecedência.",
    "Ótimo dia para focar em estudos ou trabalho interno estruturado.",
  ],
  stormy: [
    "Alerta de tempestade: evite sair de casa se não for estritamente necessário.",
    "Recomenda-se desplugar aparelhos eletrônicos sensíveis da tomada.",
    "Atenção para possíveis oscilações na rede elétrica ou de internet.",
  ],
  snowy: [
    "Frio extremo detectado. Vista-se em camadas reforçadas.",
    "Cuidado com pistas escorregadias ao dirigir.",
    "Ligue o aquecimento interno e consuma bebidas quentes.",
  ],
  night: [
    "Período noturno limpo. Ideal para descanso e rotina de sono saudável.",
    "Recomenda-se reduzir as luzes azuis nos dispositivos.",
    "Céu limpo ideal para observação estelar.",
  ],
  cloudy: [
    "Clima ameno e nublado. Confortável para caminhadas.",
    "Sem grandes alertas climáticos. Bom para atividades rotineiras.",
    "Sensação de temperatura constante ao longo do período.",
  ],
};

// Dias da semana para previsões
const DAYS_OF_WEEK = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export async function fetchWeather(city: string = "Brasília", isFallback: boolean = false): Promise<WeatherData> {
  const apiKey = process.env.NEXT_PUBLIC_WEATHER_API_KEY || process.env.WEATHER_API_KEY;
  
  if (!apiKey || isFallback) {
    // Modo Simulação/Fallback determinístico baseado no nome da cidade
    const seed = city.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const temp = 15 + (seed % 20); // 15 a 35 graus
    const humidity = 40 + (seed % 50); // 40% a 90%
    const windSpeed = 5 + (seed % 25); // 5 a 30 km/h
    
    // Escolhe condição baseada na hora atual e no seed
    const hour = new Date().getHours();
    let condition: WeatherCondition = "sunny";
    
    if (hour >= 18 || hour < 6) {
      condition = "night";
    } else if (seed % 6 === 0) {
      condition = "stormy";
    } else if (seed % 5 === 0) {
      condition = "snowy";
    } else if (seed % 3 === 0) {
      condition = "rainy";
    } else if (seed % 2 === 0) {
      condition = "cloudy";
    }
    
    const descriptions: Record<WeatherCondition, string> = {
      sunny: "Ensolarado e Céu Aberto",
      rainy: "Chuva Moderada",
      stormy: "Tempestade com Raios",
      snowy: "Frio com Neve",
      night: "Céu Estrelado e Limpo",
      cloudy: "Parcialmente Nublado",
    };

    const forecast7Days = Array.from({ length: 7 }).map((_, i) => {
      const date = new Date();
      date.setDate(date.getDate() + i);
      const dayName = DAYS_OF_WEEK[date.getDay()];
      
      let dayCond: WeatherCondition = "sunny";
      if ((seed + i) % 5 === 0) dayCond = "rainy";
      else if ((seed + i) % 7 === 0) dayCond = "cloudy";
      else if ((seed + i) % 9 === 0) dayCond = "stormy";
      
      const max = temp + 2 + (i % 3);
      const min = temp - 4 - (i % 2);

      return {
        day: i === 0 ? "Hoje" : dayName,
        tempMax: Math.round(max),
        tempMin: Math.round(min),
        condition: dayCond,
      };
    });

    return {
      city,
      condition,
      temp: Math.round(temp),
      feelsLike: Math.round(temp + (humidity > 70 ? 2 : -1)),
      humidity,
      windSpeed,
      description: descriptions[condition],
      recommendations: RECOMMENDATIONS_MAP[condition],
      forecast7Days,
    };
  }

  try {
    // Requisição real para OpenWeatherMap ou WeatherAPI
    // Aqui usamos OpenWeatherMap como padrão
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric&lang=pt_br`
    );
    if (!res.ok) {
      throw new Error("Erro na resposta da API de Clima");
    }
    const data = await res.json();
    
    const current = data.list[0];
    const temp = current.main.temp;
    const humidity = current.main.humidity;
    const windSpeed = Math.round(current.wind.speed * 3.6); // m/s para km/h
    const weatherCode = current.weather[0].id;
    const description = current.weather[0].description;
    
    // Mapeamento de códigos de clima do OpenWeatherMap para o nosso padrão
    let condition: WeatherCondition = "sunny";
    const hour = new Date().getHours();
    
    if (weatherCode >= 200 && weatherCode < 300) {
      condition = "stormy";
    } else if (weatherCode >= 300 && weatherCode < 600) {
      condition = "rainy";
    } else if (weatherCode >= 600 && weatherCode < 700) {
      condition = "snowy";
    } else if (weatherCode === 800) {
      condition = (hour >= 18 || hour < 6) ? "night" : "sunny";
    } else {
      condition = "cloudy";
    }

    // Processamento de previsão de 7 dias simplificado (filtrando um item por dia)
    const dailyData: any[] = [];
    const seenDays = new Set<string>();
    
    for (const item of data.list) {
      const date = new Date(item.dt * 1000);
      const dayKey = date.toDateString();
      if (!seenDays.has(dayKey) && dailyData.length < 7) {
        seenDays.add(dayKey);
        dailyData.push(item);
      }
    }

    const forecast7Days = dailyData.map((item, i) => {
      const date = new Date(item.dt * 1000);
      const dayName = DAYS_OF_WEEK[date.getDay()];
      const itemCode = item.weather[0].id;
      
      let dayCond: WeatherCondition = "sunny";
      if (itemCode >= 200 && itemCode < 300) dayCond = "stormy";
      else if (itemCode >= 300 && itemCode < 600) dayCond = "rainy";
      else if (itemCode >= 600 && itemCode < 700) dayCond = "snowy";
      else if (itemCode > 800) dayCond = "cloudy";

      return {
        day: i === 0 ? "Hoje" : dayName,
        tempMax: Math.round(item.main.temp_max),
        tempMin: Math.round(item.main.temp_min),
        condition: dayCond,
      };
    });

    return {
      city: data.city.name,
      condition,
      temp: Math.round(temp),
      feelsLike: Math.round(current.main.feels_like),
      humidity,
      windSpeed,
      description: description.charAt(0).toUpperCase() + description.slice(1),
      recommendations: RECOMMENDATIONS_MAP[condition],
      forecast7Days,
    };
  } catch (error) {
    console.error("Falha ao buscar clima da API, usando fallback simulado:", error);
    // Em caso de erro na API real, retorna o mock
    return fetchWeather(city, true);
  }
}
