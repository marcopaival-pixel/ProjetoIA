FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY services /app/services
CMD ["uvicorn", "services.ia_guardia.analyser:app", "--host", "0.0.0.0", "--port", "8000"]
