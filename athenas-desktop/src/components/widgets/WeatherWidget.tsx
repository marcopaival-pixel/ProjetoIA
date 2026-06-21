import React from "react";

type WeatherWidgetProps = {
  data?: any;
};

export function WeatherWidget({ data }: WeatherWidgetProps) {
  const location = data?.location || "São Paulo, SP";
  const currentTemp = 26;
  const condition = "Ensolarado";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        minHeight: "70vh",
        color: "#f1f5f9",
        fontFamily: "system-ui, sans-serif",
        padding: "16px",
        background: "#0A0F1C",
        boxSizing: "border-box",
      }}
    >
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

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "16px", height: "100%" }}>
        
        {/* Coluna Esquerda */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          
          <div className="glass-card hero-card" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "300px" }}>
            <div className="hero-bg" />
            <div style={{ position: "relative", zIndex: 10, display: "flex", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", color: "#e2e8f0" }}>
                  <span style={{ fontWeight: 600, fontSize: "1.125rem" }}>{location}</span>
                </div>
                <div className="temp-huge" style={{ marginBottom: "8px" }}>{currentTemp}°C</div>
                <div style={{ fontSize: "1.25rem", fontWeight: 500 }}>{condition}</div>
                <div style={{ fontSize: "0.875rem", color: "#cbd5e1", marginTop: "4px" }}>Sensação térmica: 28°C</div>
              </div>
              <div style={{ marginTop: "16px", marginRight: "16px" }}>
                <div className="sun-icon" />
              </div>
            </div>
            
            <div style={{ position: "relative", zIndex: 10, display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "16px", background: "rgba(0,0,0,0.2)", padding: "16px", borderRadius: "12px", marginTop: "32px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Umidade</span>
                <span style={{ fontWeight: 500 }}>65%</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Vento</span>
                <span style={{ fontWeight: 500 }}>12 km/h</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>UV</span>
                <span style={{ fontWeight: 500, color: "#facc15" }}>Alto</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Chuva</span>
                <span style={{ fontWeight: 500 }}>0%</span>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <div style={{ fontSize: "0.875rem", color: "#94a3b8", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "16px" }}>Previsão por Hora</div>
            <div style={{ display: "flex", justifyContent: "space-between", overflowX: "auto", paddingBottom: "8px", gap: "16px" }}>
              {[
                { time: "Agora", temp: 26, icon: "☀️" },
                { time: "10:00", temp: 27, icon: "☀️" },
                { time: "11:00", temp: 28, icon: "☁️" },
                { time: "12:00", temp: 28, icon: "🌧️" },
                { time: "13:00", temp: 29, icon: "🌧️" },
                { time: "14:00", temp: 29, icon: "☁️" },
                { time: "15:00", temp: 27, icon: "☀️" },
              ].map((item, idx) => (
                <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", minWidth: "60px" }}>
                  <span style={{ color: idx === 0 ? "#38bdf8" : "#94a3b8", fontWeight: idx === 0 ? 600 : 400, fontSize: "0.75rem" }}>{item.time}</span>
                  <div style={{ padding: "8px", background: "rgba(30,41,59,0.5)", borderRadius: "50%", border: "1px solid rgba(51,65,85,0.5)", fontSize: "1.25rem" }}>
                    {item.icon}
                  </div>
                  <span style={{ fontWeight: 500, fontSize: "0.875rem" }}>{item.temp}°</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna Direita */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          
          <div className="glass-card" style={{ flex: 1 }}>
            <div style={{ fontSize: "0.875rem", color: "#94a3b8", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "16px" }}>Próximos 7 Dias</div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {[
                { day: "Hoje", icon: "☀️", min: 21, max: 29 },
                { day: "Amanhã", icon: "☁️", min: 20, max: 27 },
                { day: "Quarta", icon: "🌧️", min: 19, max: 24 },
                { day: "Quinta", icon: "🌧️", min: 19, max: 25 },
                { day: "Sexta", icon: "☀️", min: 18, max: 28 },
                { day: "Sábado", icon: "☀️", min: 21, max: 30 },
                { day: "Domingo", icon: "☁️", min: 22, max: 31 },
              ].map((day, idx) => (
                <div key={idx} className="forecast-row" style={{ fontSize: "0.875rem" }}>
                  <span style={{ color: idx === 0 ? "#e2e8f0" : "#94a3b8", fontWeight: idx === 0 ? 500 : 400 }}>{day.day}</span>
                  <div style={{ display: "flex", justifyContent: "center" }}>{day.icon}</div>
                  <span style={{ color: "#94a3b8", textAlign: "right" }}>{day.min}°</span>
                  <span style={{ color: "#e2e8f0", textAlign: "right", fontWeight: 500 }}>{day.max}°</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card" style={{ minHeight: "160px", padding: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
            <div 
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage: "url('https://images.unsplash.com/photo-1584267385494-9fdd9a71ad75?q=80&w=600&auto=format&fit=crop')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                opacity: 0.6
              }}
            />
            <div style={{ position: "relative", zIndex: 10, padding: "16px", background: "linear-gradient(to top, #0A0F1C, transparent)", paddingTop: "48px" }}>
              <div style={{ fontSize: "0.875rem", fontWeight: 500, color: "#e2e8f0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>🛰️</span> Radar Meteorológico Ativo
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
