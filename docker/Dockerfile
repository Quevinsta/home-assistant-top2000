FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir flask requests tzdata openpyxl defusedxml xlrd==2.0.2
COPY app.py .
EXPOSE 5060
CMD ["python", "-u", "app.py"]
