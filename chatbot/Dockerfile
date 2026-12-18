# ── Chatbot Python ───────────────────────────────────────
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
ENV OLLAMA_MODEL=llama3.2:3b \
    OLLAMA_NUM_CTX=4096 \
    OLLAMA_TIMEOUT=150
EXPOSE 8000
CMD ["python", "app.py"]
