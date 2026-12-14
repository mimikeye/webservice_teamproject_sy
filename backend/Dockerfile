
# Gradle 빌드 단계
FROM eclipse-temurin:17-jdk AS builder

WORKDIR /workspace

COPY . .

RUN chmod +x ./gradlew && \
    ./gradlew clean bootJar --no-daemon && \
    JAR_FILE="$(find build/libs -maxdepth 1 -type f -name '*.jar' ! -name '*-plain.jar' | head -n 1)" && \
    test -n "$JAR_FILE" && \
    cp "$JAR_FILE" /workspace/app.jar

# 실행 단계
FROM eclipse-temurin:17-jre

WORKDIR /app

COPY --from=builder /workspace/app.jar ./app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
