FROM maven:3.9-eclipse-temurin-17-alpine AS build

WORKDIR /workspace

# Copy parent pom + all module poms first (cache dependencies)
COPY pom.xml .
COPY common-lib/pom.xml common-lib/pom.xml
COPY config-server/pom.xml config-server/pom.xml
COPY service-discovery/pom.xml service-discovery/pom.xml
COPY api-gateway/pom.xml api-gateway/pom.xml
COPY services/user-service/pom.xml services/user-service/pom.xml
COPY services/video-service/pom.xml services/video-service/pom.xml
COPY services/transcoding-service/pom.xml services/transcoding-service/pom.xml
COPY services/channel-service/pom.xml services/channel-service/pom.xml
COPY services/comment-service/pom.xml services/comment-service/pom.xml
COPY services/reaction-service/pom.xml services/reaction-service/pom.xml
COPY services/search-service/pom.xml services/search-service/pom.xml
COPY services/notification-service/pom.xml services/notification-service/pom.xml
COPY services/analytics-service/pom.xml services/analytics-service/pom.xml

# Download dependencies (cached layer)
RUN mvn dependency:go-offline -pl config-server -am -q || true

# Copy source code
COPY common-lib/src common-lib/src
COPY config-server/src config-server/src

# Build
RUN mvn clean package -pl config-server -am -DskipTests -q

# ── Runtime ──
FROM eclipse-temurin:17-jre-alpine

RUN apk add --no-cache curl

WORKDIR /app
COPY --from=build /workspace/config-server/target/config-server-*.jar app.jar

EXPOSE 8888

HEALTHCHECK --interval=15s --timeout=10s --retries=10 --start-period=40s \
    CMD curl -sf http://localhost:8888/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
