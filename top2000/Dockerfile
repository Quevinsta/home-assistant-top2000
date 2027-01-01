FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir flask requests tzdata openpyxl defusedxml pypdf==6.21.4 xlrd==2.0.2
COPY app.py broadcast_schedule.py cover_matching.py playlist.py reveal.py live_checks.py music_facts.py presenters.py start.py shutdown.py config.yaml ./
ENV TZ=Europe/Amsterdam
CMD ["python", "-u", "start.py"]
