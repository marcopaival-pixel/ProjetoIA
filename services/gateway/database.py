import os
import hashlib
from sqlalchemy import create_engine, Column, Integer, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://nexus:nexus_password@postgres:5432/nexusdb")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    level = Column(Integer, default=1)
    is_active = Column(Boolean, default=True)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String)
    resource = Column(String)
    details = Column(Text)
    previous_hash = Column(String)
    current_hash = Column(String)

    def generate_hash(self):
        data = f"{self.timestamp}{self.user_id}{self.action}{self.resource}{self.details}{self.previous_hash}"
        self.current_hash = hashlib.sha256(data.encode()).hexdigest()

class KnowledgePackage(Base):
    __tablename__ = "knowledge_packages"
    id = Column(Integer, primary_key=True, index=True)
    niche = Column(String, index=True)
    version = Column(String, default="1.0")
    layer = Column(Integer, default=1)
    content = Column(Text)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class MasterMemoryLog(Base):
    __tablename__ = "master_memory_logs"
    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text)
    source_type = Column(String) # PDF, URL, Manual, Video
    source_reference = Column(String) # Nome do arquivo, link do youtube
    discipline = Column(String) # Gestão, Vendas, etc.
    layer = Column(Integer) # 1 ou 2
    version = Column(String, default="1.0")
    date_added = Column(DateTime, default=datetime.utcnow)

class LearningSuggestion(Base):
    __tablename__ = "learning_suggestions"
    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(String, index=True) # IA Filha Origem
    category = Column(String)
    confidence_score = Column(Integer)
    summary = Column(Text)
    status = Column(String, default="pending_council") # pending_council, pending_human, approved, rejected
    council_analysis = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ClientTelemetry(Base):
    """Missão 4: Log diário consolidado das interações das IAs filhas."""
    __tablename__ = "client_telemetry"
    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(String, index=True)
    total_interactions = Column(Integer, default=0)
    complaints = Column(Text) # Queixas mais comuns
    inquiries = Column(Text)  # Dúvidas mais comuns
    created_at = Column(DateTime, default=datetime.utcnow)

class ExecutiveReport(Base):
    """Missão 4: Relatório estratégico gerado pela IA Mãe."""
    __tablename__ = "executive_reports"
    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(String, index=True)
    report_content = Column(Text) 
    created_at = Column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(bind=engine)
