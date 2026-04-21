FROM eclipse-temurin:17-jre-alpine

LABEL description="Netflix Eureka Server - Service Discovery"

WORKDIR /app

COPY target/service-discovery-*.jar app.jar

EXPOSE 8761

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8761/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
