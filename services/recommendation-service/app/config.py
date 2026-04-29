"""
Application configuration using Pydantic Settings.
Reads from environment variables with sensible defaults for local development.
"""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Central configuration for the recommendation service."""

    # ── Service Identity ──
    APP_NAME: str = "recommendation-service"
    APP_PORT: int = 8089
    DEBUG: bool = False

    # ── PostgreSQL (interaction store) ──
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "recommendation_db"
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"

    @property
    def database_url(self) -> str:
        return (
            f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    # ── Redis (caching) ──
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_PASSWORD: str = ""
    REDIS_RECOMMENDATION_TTL: int = 3600  # 1 hour

    @property
    def redis_url(self) -> str:
        if self.REDIS_PASSWORD:
            return f"redis://:{self.REDIS_PASSWORD}@{self.REDIS_HOST}:{self.REDIS_PORT}/1"
        return f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/1"

    # ── Kafka ──
    KAFKA_SERVERS: str = "localhost:9092"

    # ── Internal Service URLs ──
    VIDEO_SERVICE_URL: str = "http://localhost:8083"

    # ── Eureka ──
    EUREKA_HOST: str = "localhost"
    EUREKA_PORT: int = 8761

    @property
    def eureka_url(self) -> str:
        return f"http://{self.EUREKA_HOST}:{self.EUREKA_PORT}/eureka/"

    # ── ML Model Config ──
    MODEL_DIR: str = "/app/models"
    ALS_FACTORS: int = 128
    ALS_ITERATIONS: int = 15
    ALS_REGULARIZATION: float = 0.01
    TFIDF_MAX_FEATURES: int = 10_000
    MODEL_RETRAIN_INTERVAL_HOURS: int = 6
    MIN_INTERACTIONS_FOR_CF: int = 5  # min interactions before CF kicks in

    model_config = {"env_file": ".env", "extra": "ignore"}


@lru_cache()
def get_settings() -> Settings:
    return Settings()
