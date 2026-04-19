import os


class Settings:
  APP_NAME = os.getenv('APP_NAME', 'Horse Game API')
  APP_VERSION = os.getenv('APP_VERSION', '0.1.0')
  DEBUG = os.getenv('DEBUG', 'true').lower() == 'true'
  CORS_ORIGINS = [
    origin.strip() for origin in os.getenv(
      'CORS_ORIGINS',
      'http://127.0.0.1:5173,http://localhost:5173'
    ).split(',')
  ]


settings = Settings()
