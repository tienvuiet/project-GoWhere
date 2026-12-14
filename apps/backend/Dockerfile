# syntax=docker/dockerfile:1.7
# Build with the repository root as the context.
FROM eclipse-temurin:21.0.11_10-jdk-jammy AS build
WORKDIR /workspace
COPY apps/backend/ apps/backend/
COPY database/migrations/ database/migrations/
RUN chmod +x apps/backend/mvnw
WORKDIR /workspace/apps/backend
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -ntp -DskipTests package

FROM eclipse-temurin:21.0.11_10-jre-jammy
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system gowhere && useradd --system --gid gowhere gowhere
WORKDIR /app
COPY --from=build --chown=gowhere:gowhere /workspace/apps/backend/target/gowhere.jar app.jar
USER gowhere
EXPOSE 8080 8081
HEALTHCHECK --interval=15s --timeout=6s --start-period=90s --retries=5 \
    CMD curl --fail --silent --output /dev/null http://127.0.0.1:8081/actuator/health/readiness
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
