# Image backend Spring Boot OrgSpace. Dipakai docker-compose.yml (dev) dan docker-compose.prod.yml (prod) di root repo;
# profile (dev/prod) dipilih lewat SPRING_PROFILES_ACTIVE di file compose, bukan di sini.

# ---------- Tahap 1: build JAR dengan Maven wrapper (JDK 21, sama dengan laptop) ----------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src

# Salin file Maven dulu: selama pom.xml tidak berubah, unduhan dependency diambil dari cache Docker.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
# sed: buang CRLF jika repo di-clone di Windows tanpa .gitattributes (error "sh\r: not found").
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
RUN --mount=type=cache,target=/root/.m2 ./mvnw -q -B dependency:go-offline

COPY src/ src/
RUN --mount=type=cache,target=/root/.m2 ./mvnw -q -B -DskipTests package \
    && cp target/templateapp-*.jar /app.jar

# ---------- Tahap 2: image kecil berisi JRE + JAR saja ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Jalan sebagai user biasa, bukan root. Folder data dibuat di sini agar volume Docker mewarisi pemiliknya.
RUN groupadd --system orgspace && useradd --system --gid orgspace --home /app orgspace \
    && mkdir -p /app/data /app/uploads && chown -R orgspace:orgspace /app
USER orgspace

COPY --from=build --chown=orgspace:orgspace /app.jar /app/app.jar

# Semua folder data bawaan application.yml relatif ke /app: uploads/ (ZIP & paket template) dan data/ (logo, foto
# profil, aset website, gambar landing, situs). Keduanya dipasang sebagai volume di file compose.
VOLUME ["/app/data", "/app/uploads"]
EXPOSE 8080
ENV TZ=Asia/Jakarta
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
