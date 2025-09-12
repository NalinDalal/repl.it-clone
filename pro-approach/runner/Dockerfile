# Use the official Bun image (based on Debian slim)
FROM oven/bun:1

# Set the working directory in the container
WORKDIR /code

# Copy package manifests
COPY bun.lock package.json ./

# Install dependencies with Bun
RUN bun install

# Copy the rest of your app
COPY . .

# Your app binds to port 3000
EXPOSE 3000

# Run your app with Bun
CMD ["bun", "index.ts"]

