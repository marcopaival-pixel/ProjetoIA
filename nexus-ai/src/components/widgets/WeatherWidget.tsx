import React from "react";
import { Cloud, CloudRain, Droplets, MapPin, Navigation, Sun, Wind } from "lucide-react";

type WeatherWidgetProps = {
  data?: any;
  fullScreen?: boolean;
};

export function WeatherWidget({ data, fullScreen }: WeatherWidgetProps) {
  const location = data?.location || "São Paulo, SP";
  const currentTemp = 26;
  const condition = "Ensolarado";

  return (
    <div className={`flex flex-col w-full h-full text-slate-100 font-sans ${fullScreen ? "p-4" : ""}`}>
      <style>{`
        .glass-card {
          background: rgba(17, 24, 39, 0.7);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          padding: 20px;
          position: relative;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        }
        .hero-card {
          background: linear-gradient(135deg, rgba(14, 165, 233, 0.1) 0%, rgba(30, 58, 138, 0.3) 100%);
        }
        .hero-bg {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background: url('https://images.unsplash.com/photo-1592210454359-9043f067919b?q=80&w=1200&auto=format&fit=crop') no-repeat center center;
          background-size: cover;
          opacity: 0.25;
          z-index: 0;
          mix-blend-mode: luminosity;
        }
        .temp-huge {
          font-size: 5rem;
          font-weight: 300;
          line-height: 1;
          color: white;
          text-shadow: 0 4px 12px rgba(0,0,0,0.5);
        }
        .sun-icon {
          width: 80px;
          height: 80px;
          background: radial-gradient(circle at center, #fbbf24 0%, #f59e0b 60%, transparent 100%);
          border-radius: 50%;
          box-shadow: 0 0 40px #f59e0b, inset 0 0 20px #fef08a;
          animation: pulse-sun 4s infinite alternate;
        }
        @keyframes pulse-sun {
          0% { transform: scale(1); box-shadow: 0 0 30px rgba(245, 158, 11, 0.6); }
          100% { transform: scale(1.05); box-shadow: 0 0 50px rgba(245, 158, 11, 0.9); }
        }
        .forecast-row {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr;
          gap: 12px;
          align-items: center;
          padding: 8px 0;
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .forecast-row:last-child {
          border-bottom: none;
        }
      `}</style>

      {/* Grid Layout Principal */}
      <div className={`grid gap-4 ${fullScreen ? "grid-cols-1 lg:grid-cols-12 h-full" : "grid-cols-1"}`}>
        
        {/* Coluna Esquerda */}
        <div className={`flex flex-col gap-4 ${fullScreen ? "lg:col-span-8" : ""}`}>
          
          {/* Hero Card */}
          <div className="glass-card hero-card flex-1 min-h-[300px] flex flex-col justify-between">
            <div className="hero-bg" />
            <div className="relative z-10 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-2 text-slate-200">
                  <MapPin className="w-5 h-5 text-sky-400" />
                  <span className="font-semibold text-lg">{location}</span>
                </div>
                <div className="temp-huge mb-2">{currentTemp}°C</div>
                <div className="text-xl font-medium text-slate-100">{condition}</div>
                <div className="text-sm text-slate-300 mt-1">Sensação térmica: 28°C</div>
              </div>
              <div className="mt-4 mr-4">
                <div className="sun-icon" />
              </div>
            </div>
            <div className="relative z-10 mt-8 grid grid-cols-4 gap-4 bg-black/20 p-4 rounded-xl backdrop-blur-sm border border-white/5">
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-400">Umidade</span>
                <span className="font-medium">65%</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-400">Vento</span>
                <span className="font-medium">12 km/h</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-400">UV</span>
                <span className="font-medium text-yellow-400">Alto</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-400">Chuva</span>
                <span className="font-medium">0%</span>
              </div>
            </div>
          </div>

          {/* Previsão por Hora */}
          <div className="glass-card">
            <div className="text-sm text-slate-400 font-semibold uppercase tracking-wider mb-4">Previsão por Hora</div>
            <div className="flex justify-between items-center overflow-x-auto pb-2 gap-4">
              {[
                { time: "Agora", temp: 26, icon: <Sun className="text-yellow-400" /> },
                { time: "10:00", temp: 27, icon: <Sun className="text-yellow-400" /> },
                { time: "11:00", temp: 28, icon: <Cloud className="text-slate-300" /> },
                { time: "12:00", temp: 28, icon: <CloudRain className="text-sky-300" /> },
                { time: "13:00", temp: 29, icon: <CloudRain className="text-sky-300" /> },
                { time: "14:00", temp: 29, icon: <Cloud className="text-slate-300" /> },
                { time: "15:00", temp: 27, icon: <Sun className="text-yellow-400" /> },
              ].map((item, idx) => (
                <div key={idx} className="flex flex-col items-center gap-3 min-w-[60px]">
                  <span className={idx === 0 ? "text-sky-400 font-semibold text-xs" : "text-slate-400 text-xs"}>{item.time}</span>
                  <div className="p-2 bg-slate-800/50 rounded-full border border-slate-700/50">
                    {item.icon}
                  </div>
                  <span className="font-medium text-sm">{item.temp}°</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna Direita */}
        <div className={`flex flex-col gap-4 ${fullScreen ? "lg:col-span-4" : ""}`}>
          
          {/* Previsão 7 Dias */}
          <div className="glass-card flex-1">
            <div className="text-sm text-slate-400 font-semibold uppercase tracking-wider mb-4">Próximos 7 Dias</div>
            <div className="flex flex-col">
              {[
                { day: "Hoje", icon: <Sun className="w-4 h-4 text-yellow-400" />, min: 21, max: 29 },
                { day: "Amanhã", icon: <Cloud className="w-4 h-4 text-slate-300" />, min: 20, max: 27 },
                { day: "Quarta", icon: <CloudRain className="w-4 h-4 text-sky-400" />, min: 19, max: 24 },
                { day: "Quinta", icon: <CloudRain className="w-4 h-4 text-sky-400" />, min: 19, max: 25 },
                { day: "Sexta", icon: <Sun className="w-4 h-4 text-yellow-400" />, min: 18, max: 28 },
                { day: "Sábado", icon: <Sun className="w-4 h-4 text-yellow-400" />, min: 21, max: 30 },
                { day: "Domingo", icon: <Cloud className="w-4 h-4 text-slate-300" />, min: 22, max: 31 },
              ].map((day, idx) => (
                <div key={idx} className="forecast-row text-sm">
                  <span className={idx === 0 ? "text-slate-200 font-medium" : "text-slate-400"}>{day.day}</span>
                  <div className="flex justify-center">{day.icon}</div>
                  <span className="text-slate-400 text-right">{day.min}°</span>
                  <span className="text-slate-200 text-right font-medium">{day.max}°</span>
                </div>
              ))}
            </div>
          </div>

          {/* Radar Clima */}
          <div className="glass-card min-h-[160px] relative overflow-hidden flex flex-col justify-end p-0">
            <div 
              className="absolute inset-0 bg-slate-800"
              style={{
                backgroundImage: "url('https://images.unsplash.com/photo-1584267385494-9fdd9a71ad75?q=80&w=600&auto=format&fit=crop')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                opacity: 0.6
              }}
            />
            <div className="relative z-10 p-4 bg-gradient-to-t from-[#0A0F1C] to-transparent pt-12">
              <div className="text-sm font-medium text-slate-200 flex items-center gap-2">
                <Navigation className="w-4 h-4 text-sky-400" />
                Radar Meteorológico Ativo
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
