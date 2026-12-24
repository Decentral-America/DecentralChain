# renovate: image=swaggerapi/swagger-ui tag=v5.36.0
FROM swaggerapi/swagger-ui:v5.36.0@sha256:a6c9dae9b7bf7aa691ad8cf76574d0a9c3c8ce6e0d3946d6bb55acc36f24c4e5

ENV SWAGGER_JSON=/app/openapi.json
ENV BASE_URL=/docs

COPY openapi.json /app/openapi.json

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO /dev/null http://localhost:8080/docs/ || exit 1
