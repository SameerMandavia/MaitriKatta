# The API. Used by ../compose.yaml
FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /api
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src src
# The tests run in GitHub Actions. They need a database.
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:21-jre-alpine
RUN adduser -D -H api && mkdir -p /data/uploads && chown -R api /data
USER api
WORKDIR /data
COPY --from=build /api/target/api-*.jar /api.jar
ENV UPLOAD_DIR=/data/uploads SPRING_PROFILES_ACTIVE=prod JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=40
VOLUME /data/uploads
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=90s --retries=6 CMD wget -qO /dev/null http://127.0.0.1:8080/actuator/health
ENTRYPOINT ["java", "-jar", "/api.jar"]
