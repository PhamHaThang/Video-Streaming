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

RUN mvn dependency:go-offline -pl services/transcoding-service -am -q || true

COPY common-lib/src common-lib/src
COPY services/transcoding-service/src services/transcoding-service/src

RUN mvn clean package -pl services/transcoding-service -am -DskipTests -q

# ── Runtime (with FFmpeg) ──
FROM eclipse-temurin:17-jre-alpine

# Install FFmpeg + curl for healthcheck
RUN apk add --no-cache ffmpeg curl

WORKDIR /app
RUN mkdir -p /tmp/transcode

COPY --from=build /workspace/services/transcoding-service/target/transcoding-service-*.jar app.jar

EXPOSE 8090

ENV JAVA_OPTS="-Xmx2g -XX:+UseG1GC"

HEALTHCHECK --interval=15s --timeout=10s --retries=10 --start-period=40s \
    CMD curl -sf http://localhost:8090/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
