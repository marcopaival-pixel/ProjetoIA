import os
import sys
from datetime import datetime

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from services.gateway.database import SessionLocal, MasterMemoryLog
from services.ia_mae.vector_memory import MemoryManager

class IngestionPipeline:
    def __init__(self, memory_manager: MemoryManager):
        self.memory = memory_manager

    def process_document(self, file_path: str, source_type: str, discipline: str, layer: int = 1, version: str = "1.0") -> dict:
        """Extrai texto de documentos (PDF, DOCX, etc)"""
        # Mocking extraction based on file extension
        ext = file_path.split('.')[-1].lower()
        extracted_text = f"[Mocked extracted text from {ext} file: {os.path.basename(file_path)}]"
        
        return self._save_to_memory(extracted_text, source_type, os.path.basename(file_path), discipline, layer, version)

    def process_web_url(self, url: str, discipline: str, layer: int = 1, version: str = "1.0") -> dict:
        """Faz scraping de conteúdo web"""
        # Mocking web scraping
        extracted_text = f"[Mocked web content from {url}]"
        
        return self._save_to_memory(extracted_text, "URL", url, discipline, layer, version)

    def process_media(self, media_path_or_url: str, source_type: str, discipline: str, layer: int = 1, version: str = "1.0") -> dict:
        """Extrai transcrição de áudio ou vídeo"""
        extracted_text = ""
        
        if "youtube" in source_type.lower() or "youtu.be" in media_path_or_url:
            import re
            from youtube_transcript_api import YouTubeTranscriptApi
            
            # Extract video ID
            video_id_match = re.search(r"(?:v=|\/)([0-9A-Za-z_-]{11}).*", media_path_or_url)
            if video_id_match:
                video_id = video_id_match.group(1)
                try:
                    transcript_list = YouTubeTranscriptApi.get_transcript(video_id, languages=['pt', 'en'])
                    extracted_text = " ".join([t['text'] for t in transcript_list])
                except Exception as e:
                    return {"status": "error", "message": f"Falha ao extrair legenda do YouTube: {e}"}
            else:
                return {"status": "error", "message": "ID do vídeo do YouTube não encontrado na URL."}
        else:
            # Fallback for other mock audio/video
            extracted_text = f"[Mocked transcription from {source_type}: {media_path_or_url}]"
        
        return self._save_to_memory(extracted_text, source_type, media_path_or_url, discipline, layer, version)


    def process_manual_entry(self, text: str, title: str, discipline: str, layer: int = 1, version: str = "1.0") -> dict:
        """Ingestão de texto manual feito pelo administrador"""
        return self._save_to_memory(text, "Manual", title, discipline, layer, version)

    def _save_to_memory(self, content: str, source_type: str, source_reference: str, discipline: str, layer: int, version: str) -> dict:
        """Salva no Qdrant e no log de auditoria (MasterMemoryLog)"""
        
        # 1. Salvar no banco de vetores
        point_id = self.memory.ingest_knowledge(
            text=content,
            metadata={
                "niche": "Academias", # Default for now
                "discipline": discipline,
                "layer": layer,
                "version": version
            }
        )

        # 2. Salvar log de rastreabilidade
        db = SessionLocal()
        try:
            log = MasterMemoryLog(
                content=content,
                source_type=source_type,
                source_reference=source_reference,
                discipline=discipline,
                layer=layer,
                version=version
            )
            db.add(log)
            db.commit()
            log_id = log.id
        except Exception as e:
            db.rollback()
            return {"status": "error", "message": str(e)}
        finally:
            db.close()

        return {
            "status": "success",
            "point_id": point_id,
            "log_id": log_id,
            "source": source_reference
        }
