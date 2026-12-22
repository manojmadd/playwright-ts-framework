# Runs the whole suite in the official Playwright image (browsers + OS deps included).
#   docker build -t pw-framework .
#   docker run --rm -e ENV=qa -v "$PWD/playwright-report:/app/playwright-report" pw-framework
#   docker run --rm pw-framework npx playwright test --project=api        # any other command
FROM mcr.microsoft.com/playwright:v1.66.1-noble

# CI is deliberately NOT set: inside the container we want the local-style reporters (list + HTML + JUnit)
ENV NODE_ENV=test \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

WORKDIR /app

# dependencies first so the layer is cached until package-lock.json changes
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

CMD ["npx", "playwright", "test"]
