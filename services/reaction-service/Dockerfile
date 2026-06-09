FROM eclipse-temurin:17-jre-alpine

RUN apk add --no-cache curl

WORKDIR /app
COPY services/reaction-service/target/reaction-service-*.jar app.jar

EXPOSE 8085

HEALTHCHECK --interval=15s --timeout=10s --retries=10 --start-period=40s \
    CMD curl -sf http://localhost:8085/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
